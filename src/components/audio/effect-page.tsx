"use client"
import { useState, useMemo, useEffect } from "react"
import { AudioConverter } from "./converter"
import { BenchFrame } from "../bench-frame"
import { describeTool, type Options } from "@/core"
import {
  audioEffects,
  effectSuffix,
  chanModes,
  depths,
  rates,
} from "@/core/engines/audio-fx-specs"
import { audioClock, seconds, type PCM, envelope } from "@/core/engines/pcm"
import { useDecodedAudio, useAudioPlayer } from "./use-audio"
import { Waveform } from "./waveform"
import { AudioInput } from "./audio-input"
import { useObjectUrl } from "../use-image-job"
import { MenuSelect } from "../menu-select"
import { Amount } from "../codes/controls"
import { ChoiceRow } from "../inspector"
import { Card } from "../ui/card"
import { Field, FieldLabel } from "../ui/field"
import { Alert, AlertDescription } from "../ui/alert"
import { Button } from "../ui/button"
import { Checkbox } from "../ui/checkbox"
import { downloadResult } from "../pdf/use-document"
type Processed = {
  blob: Blob
  peaks: Float32Array
  duration: number
  channels: number
  rate: number
}
export function AudioEffectPage({ id }: { id: string }) {
  return describeTool(id).fields.some((f) => f.key === "format") ? (
    <AudioConverter id={id} key={id} />
  ) : (
    <Effects id={id} />
  )
}
function Effects({ id }: { id: string }) {
  const spec = describeTool(id),
    defaults = useMemo(
      () => Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
      [spec],
    ),
    [o, O] = useState<Options>(defaults),
    state = useDecodedAudio(id, spec.accept),
    { a, file } = state,
    [reply, R] = useState<{
      a: PCM
      o: Options
      data: Processed & { error?: string }
    } | null>(null),
    player = useAudioPlayer(),
    source = useObjectUrl(file),
    originalPeaks = useMemo(
      () => (a ? envelope(a, 1024) : new Float32Array(0)),
      [a],
    )
  useEffect(() => {
    if (!a) return
    let w: Worker | undefined
    const timer = setTimeout(() => {
      w = new Worker(new URL("../../core/audio-worker.ts", import.meta.url))
      w.onmessage = ({ data }) => {
        R({ a, o, data })
        w?.terminate()
      }
      w.onerror = () => {
        R({
          a,
          o,
          data: { error: "Could not process the audio." } as Processed & {
            error: string
          },
        })
        w?.terminate()
      }
      w.postMessage({ a, o })
    }, 70)
    return () => {
      clearTimeout(timer)
      w?.terminate()
    }
  }, [a, o])
  useEffect(() => {
    player.stop()
  }, [file, o, player.stop])
  const matched = reply?.a === a && reply?.o === o ? reply?.data : undefined,
    r = matched?.error ? undefined : matched,
    output = useObjectUrl(r?.blob),
    ix = audioEffects.indexOf(String(o.effect)),
    change = (k: string, v: string | number | boolean) =>
      O((p) => ({ ...p, [k]: v })),
    n = (k: string, unit: string) => {
      const f = spec.fields.find((f) => f.key === k)!
      return f.type === "number" ? (
        <Amount
          label={f.label}
          min={f.min}
          max={f.max}
          step={f.step}
          unit={unit}
          value={Number(o[k])}
          change={(s) => change(k, s)}
        />
      ) : null
    }
  const current =
    player.playing === "Original" ? originalPeaks : (r?.peaks ?? originalPeaks)
  return (
    <BenchFrame
      id={id}
      status={
        r && a
          ? audioClock(seconds(a)) +
            " → " +
            audioClock(r.duration) +
            " · " +
            (r.channels === 1 ? "mono" : r.channels + " channels") +
            " · " +
            r.rate / 1000 +
            " kHz"
          : a
            ? "Processing audio…"
            : "Open audio"
      }
      commands={
        file && (
          <>
            <Button size="sm" variant="outline" onClick={state.close}>
              Close
            </Button>
            {a && (
              <Button
                size="sm"
                disabled={!r}
                onClick={() =>
                  r &&
                  downloadResult(
                    r.blob,
                    r.blob.type,
                    file.name.replace(/\.[^.]+$/, "") +
                      "-" +
                      effectSuffix[ix] +
                      ".wav",
                  )
                }
              >
                Save WAV
              </Button>
            )}
          </>
        )
      }
    >
      {!a ? (
        <AudioInput
          state={state}
          accept={spec.accept}
          title="Drop an audio file"
          description="Open an audio file to play, process and save it as WAV."
        />
      ) : (
        <div className="audio-workspace">
          <Card className="audio-card">
            <Field>
              <FieldLabel htmlFor="fx-select">Effect</FieldLabel>
              <MenuSelect
                id="fx-select"
                label="Effect"
                value={String(o.effect)}
                options={audioEffects}
                change={(v) => change("effect", v)}
              />
            </Field>
            {ix === 0 ? (
              n("speed", "×")
            ) : ix === 1 ? (
              n("tempo", "×")
            ) : ix === 2 ? (
              n("pitch", "semitones")
            ) : ix === 4 ? (
              n("peak", "dBFS")
            ) : ix === 5 ? (
              <>
                {n("floor", "dB")}
                {n("pause", "s")}
                <Field orientation="horizontal">
                  <Checkbox
                    id="fx-edges"
                    checked={!!o.edges}
                    onCheckedChange={(v) => change("edges", v === true)}
                  />
                  <FieldLabel htmlFor="fx-edges">
                    Only trim the start and end
                  </FieldLabel>
                </Field>
              </>
            ) : ix === 6 ? (
              <ChoiceRow
                label="Channels"
                values={chanModes}
                value={String(o.channels)}
                set={(v) => change("channels", v)}
              />
            ) : ix === 7 ? (
              <Field>
                <FieldLabel htmlFor="fx-rate">Sample rate</FieldLabel>
                <MenuSelect
                  id="fx-rate"
                  label="Sample rate"
                  value={String(o.rate)}
                  options={[
                    "Original",
                    ...rates.slice(1).filter((s) => +s !== a.rate),
                  ].map((s) => ({
                    value: s,
                    label:
                      s === "Original"
                        ? a.rate / 1000 + " kHz (original)"
                        : Number(s) / 1000 + " kHz",
                  }))}
                  change={(v) => change("rate", v)}
                />
              </Field>
            ) : null}
            <ChoiceRow
              label="WAV bit depth"
              values={depths}
              value={String(o.depth)}
              set={(v) => change("depth", v)}
            />
          </Card>
          {(matched?.error || player.error) && (
            <Alert>
              <AlertDescription>
                {matched?.error || player.error}
              </AlertDescription>
            </Alert>
          )}
          <Card className="audio-card">
            <header>
              <Button
                size="sm"
                variant="outline"
                disabled={!source}
                onClick={() => void player.play("Original", source || "")}
              >
                {player.playing === "Original" ? "Stop" : "Original"}{" "}
                {audioClock(seconds(a))}
              </Button>
              <Button
                size="sm"
                disabled={!r || !output}
                onClick={() => void player.play("Result", output || "")}
              >
                {player.playing === "Result" ? "Stop" : "Result"}{" "}
                {r ? audioClock(r.duration) : "…"}
              </Button>
              {r && <small>≈ {(r.blob.size / 1024).toFixed(1)} KB</small>}
            </header>
            <Waveform peaks={current} />
          </Card>
        </div>
      )}
    </BenchFrame>
  )
}
