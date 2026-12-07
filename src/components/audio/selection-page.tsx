"use client"
import { useState, useEffect, useMemo, useRef } from "react"
import { BenchFrame } from "../bench-frame"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { Field, FieldLabel } from "../ui/field"
import { Card } from "../ui/card"
import { Amount } from "../codes/controls"
import { downloadResult } from "../pdf/use-document"
import { AudioInput } from "./audio-input"
import { Waveform } from "./waveform"
import { useDecodedAudio, useAudioPlayer } from "./use-audio"
import { useObjectUrl } from "../use-image-job"
import { trackAccept } from "@/core/engines/audio-edit-specs"
import { editSelection, wavResult } from "@/core/engines/audio-edit"
import { audioClock, envelope, seconds, type PCM } from "@/core/engines/pcm"
export function SelectionPage({ id }: { id: string }) {
  const state = useDecodedAudio(id, trackAccept)
  return state.a && state.file ? (
    <Editor
      key={state.file.name + ":" + state.file.lastModified}
      id={id}
      a={state.a}
      file={state.file}
      close={state.close}
    />
  ) : (
    <BenchFrame id={id} status="Open a file">
      <AudioInput
        state={state}
        accept={trackAccept}
        title={id === "extract-audio" ? "Drop a video" : "Drop an audio file"}
        description="Cut a selection, adjust the fades and volume, and save its audio track as WAV."
      />
    </BenchFrame>
  )
}
function Editor({
  id,
  a,
  file,
  close,
}: {
  id: string
  a: PCM
  file: File
  close: () => void
}) {
  const length = seconds(a),
    [start, S] = useState(0),
    [end, E] = useState(length),
    [fi, I] = useState(0),
    [fo, O] = useState(0),
    [volume, V] = useState(0),
    duration = end - start,
    max = duration / 2,
    peaks = useMemo(() => envelope(a, 1200), [a]),
    player = useAudioPlayer(),
    [audition, A] = useState<Blob>(),
    url = useObjectUrl(audition),
    anchor = useRef<{ from: number; mode: "new" | "start" | "end" } | null>(
      null,
    ),
    min = Math.min(0.01, length),
    clamp = (v: number, lo: number, hi: number) =>
      Math.max(lo, Math.min(hi, v)),
    create = () =>
      wavResult(
        editSelection(a, start, end, fi, fo, volume),
        file.name.replace(/\.[^.]+$/, "") + "-trim.wav",
      )
  useEffect(() => {
    player.stop()
    A(undefined)
  }, [start, end, fi, fo, volume, player.stop])
  const play = useRef(false)
  useEffect(() => {
    if (url && play.current) {
      play.current = false
      void player.play("selection", url)
    }
  }, [url, player])
  const pos = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    return clamp(((e.clientX - box.left) / box.width) * length, 0, length)
  }
  return (
    <BenchFrame
      id={id}
      status={`Selection ${audioClock(start)}, ${audioClock(end)} (${audioClock(duration)})`}
      commands={
        <>
          <Button size="sm" variant="outline" onClick={close}>
            Close
          </Button>
          <Button
            size="sm"
            onClick={() => {
              const r = create()
              downloadResult(r.value, r.mime, r.filename)
            }}
          >
            Save WAV
          </Button>
        </>
      }
    >
      <div className="audio-workspace">
        <Card className="audio-card">
          <header>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                if (player.playing) {
                  player.stop()
                  return
                }
                if (audition && url) {
                  void player.play("selection", url)
                  return
                }
                play.current = true
                A(create().value)
              }}
            >
              {player.playing ? "Stop" : "Play selection"}
            </Button>
            <strong>{file.name}</strong>
            <small>{audioClock(length)}</small>
          </header>
          <Waveform
            peaks={peaks}
            overlay={
              <div
                className="wave-select"
                aria-label="Drag to select audio"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId)
                  const t = pos(e),
                    pad = (12 / e.currentTarget.clientWidth) * length
                  anchor.current = {
                    from: t,
                    mode:
                      Math.abs(t - start) < pad
                        ? "start"
                        : Math.abs(t - end) < pad
                          ? "end"
                          : "new",
                  }
                }}
                onPointerMove={(e) => {
                  const x = anchor.current
                  if (!x) return
                  const t = pos(e)
                  if (x.mode === "start") S(clamp(t, 0, end - min))
                  else if (x.mode === "end") E(clamp(t, start + min, length))
                  else {
                    const lo = clamp(Math.min(x.from, t), 0, length - min)
                    S(lo)
                    E(clamp(Math.max(x.from, t), lo + min, length))
                  }
                }}
                onPointerUp={() => {
                  anchor.current = null
                }}
                onPointerCancel={() => {
                  anchor.current = null
                }}
              >
                <span
                  style={{
                    left: (start / length) * 100 + "%",
                    width: (duration / length) * 100 + "%",
                  }}
                />
              </div>
            }
          />
          <small>
            Drag on the waveform to select, or drag the edges to adjust.
          </small>
          <div className="audio-times">
            {(["Start (s)", "End (s)"] as const).map((label, i) => (
              <TimeField
                key={label}
                label={label}
                value={i ? end : start}
                change={(v) =>
                  i
                    ? E(clamp(v, start + min, length))
                    : S(clamp(v, 0, end - min))
                }
              />
            ))}
          </div>
          <Amount
            label="Fade in"
            min={0}
            max={max}
            step={0.1}
            unit="s"
            value={Math.min(fi, max)}
            change={I}
          />
          <Amount
            label="Fade out"
            min={0}
            max={max}
            step={0.1}
            unit="s"
            value={Math.min(fo, max)}
            change={O}
          />
          <Amount
            label="Volume"
            min={-24}
            max={12}
            step={0.5}
            unit="dB"
            value={volume}
            change={V}
          />
          <small>
            Output is 16-bit WAV at {a.rate / 1000} kHz, about{" "}
            {((44 + duration * a.rate * a.channels.length * 2) / 1024).toFixed(
              1,
            )}{" "}
            KB.
          </small>
          {player.error && <small role="alert">{player.error}</small>}
        </Card>
      </div>
    </BenchFrame>
  )
}
function TimeField({
  label,
  value,
  change,
}: {
  label: string
  value: number
  change: (v: number) => void
}) {
  const [s, S] = useState(value.toFixed(2))
  useEffect(() => S(value.toFixed(2)), [value])
  return (
    <Field>
      <FieldLabel htmlFor={label}>{label}</FieldLabel>
      <Input
        type="number"
        step=".01"
        min="0"
        id={label}
        value={s}
        onChange={(e) => S(e.target.value)}
        onBlur={() => {
          if (s.trim() && Number.isFinite(+s)) change(+s)
          S(value.toFixed(2))
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur()
        }}
      />
    </Field>
  )
}
