"use client"
import { useMemo, useState, useEffect } from "react"
import { BenchFrame } from "../bench-frame"
import { useObjectUrl } from "../use-image-job"
import { useDecodedAudio } from "./use-audio"
import { AudioInput } from "./audio-input"
import { Card } from "../ui/card"
import { Button } from "../ui/button"
import { Alert, AlertDescription } from "../ui/alert"
import { Amount, ColorPair } from "../codes/controls"
import { ChoiceRow } from "../inspector"
import { downloadResult } from "../pdf/use-document"
import { type Options, describeTool } from "@/core"
import { audioClock, seconds, type PCM } from "@/core/engines/pcm"
import { measurements } from "@/core/engines/audio-analysis"
import { resolutions, scales } from "@/core/engines/audio-analysis-specs"
export function AudioAnalysisPage({ id }: { id: string }) {
  const spec = describeTool(id),
    state = useDecodedAudio(id, spec.accept),
    { file, a } = state,
    sg = id === "audio-spectrogram",
    wave = id === "audio-waveform",
    [o, O] = useState<Options>(() =>
      Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
    ),
    [reply, R] = useState<{
      a: PCM
      o: Options
      blob?: Blob
      strongest?: number
      error?: string
    }>(),
    current = a && reply?.a === a && reply.o === o ? reply : undefined,
    url = useObjectUrl(current?.blob),
    original = useObjectUrl(file),
    change = (k: string, v: string | number) => O((p) => ({ ...p, [k]: v })),
    data = useMemo(
      () =>
        a && file
          ? measurements(a, file.size, file.name.split(".").pop() || "Audio")
          : undefined,
      [a, file],
    )
  useEffect(() => {
    if (!a) return
    const w = new Worker(
      new URL("../../core/audio-analysis-worker.ts", import.meta.url),
    )
    w.onmessage = ({ data }) => {
      R({ a, o, ...data })
      w.terminate()
    }
    w.onerror = () => {
      R({ a, o, error: "Could not render the audio graph." })
      w.terminate()
    }
    w.postMessage({ a, o, id })
    return () => w.terminate()
  }, [a, o, id])
  return (
    <BenchFrame
      id={id}
      status={
        a
          ? sg
            ? `${audioClock(seconds(a))} · ${a.rate / 1000} kHz${current?.strongest ? " · strongest frequency ≈ " + current.strongest + " Hz" : ""}`
            : `${audioClock(seconds(a), false)} · ${a.rate.toLocaleString()} Hz · ${data?.Channels.toLowerCase()}`
          : "Open audio"
      }
      commands={
        file && (
          <>
            <Button size="sm" variant="outline" onClick={state.close}>
              Close
            </Button>
            <Button
              size="sm"
              disabled={!current?.blob}
              onClick={() =>
                current?.blob &&
                downloadResult(
                  current.blob,
                  "image/png",
                  file.name.replace(/\.[^.]+$/, "") +
                    (sg ? "-spectrogram.png" : "-waveform.png"),
                )
              }
            >
              {sg ? "PNG" : "Waveform PNG"}
            </Button>
          </>
        )
      }
    >
      {!file || !a || !data ? (
        <AudioInput
          title="Drop an audio file"
          description={
            sg
              ? "Inspect frequency content over time and save a spectrogram."
              : "Inspect audio properties, listen to the file and export its waveform."
          }
          state={state}
          accept={spec.accept}
        />
      ) : (
        <div className="audio-workspace analysis-workspace">
          {current?.error && (
            <Alert>
              <AlertDescription>{current.error}</AlertDescription>
            </Alert>
          )}
          {sg ? (
            <>
              <Card className="audio-card">
                <div className="spectrum-plot">
                  {url && <img alt="Spectrogram" src={url} />}
                  <div className="frequency-axis">
                    {(o.scale === "Linear"
                      ? [0.25, 0.5, 0.75].map((k) => (a.rate / 2) * k)
                      : [
                          50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000,
                        ].filter((v) => v < a.rate / 2)
                    ).map((v) => (
                      <small
                        key={v}
                        style={{
                          bottom:
                            100 *
                              (o.scale === "Linear"
                                ? v / (a.rate / 2)
                                : Math.log(v / 20) / Math.log(a.rate / 40)) +
                            "%",
                        }}
                      >
                        {v >= 1000 ? +(v / 1000).toFixed(3) + "k" : v} Hz
                      </small>
                    ))}
                  </div>
                </div>
                <div className="time-axis">
                  {[0, 0.5, 1].map((k) => (
                    <small key={k}>{audioClock(seconds(a) * k, false)}</small>
                  ))}
                </div>
              </Card>
              <Card className="audio-card spectrum-controls">
                <ChoiceRow
                  label="Frequency scale"
                  values={scales}
                  value={String(o.scale)}
                  set={(v) => change("scale", v)}
                />
                <ChoiceRow
                  label="Resolution"
                  values={resolutions}
                  value={String(o.resolution)}
                  set={(v) => change("resolution", v)}
                />
                <Amount
                  label="Noise floor"
                  min={-140}
                  max={-30}
                  value={Number(o.floor)}
                  unit="dB"
                  change={(v) => change("floor", v)}
                />
              </Card>
            </>
          ) : (
            <>
              <Card className="audio-card">
                <div>
                  <strong>{file.name}</strong>
                  <p>{data.Size}</p>
                </div>
                <div className="waveform-preview">
                  {url && <img alt="Audio waveform" src={url} />}
                </div>
                <audio
                  controls
                  src={original || undefined}
                  aria-label="Audio preview"
                />
                {wave && (
                  <div className="audio-times">
                    {[
                      ["color", "Waveform color"],
                      ["background", "Background"],
                    ].map(([k, label]) => (
                      <ColorPair
                        key={k}
                        label={label}
                        value={String(o[k])}
                        change={(v) => change(k, v)}
                      />
                    ))}
                  </div>
                )}
              </Card>
              <div className="audio-stats">
                {Object.entries(data).map(([key, value]) => (
                  <Card key={key}>
                    <small>{key}</small>
                    <strong>{value}</strong>
                  </Card>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </BenchFrame>
  )
}
