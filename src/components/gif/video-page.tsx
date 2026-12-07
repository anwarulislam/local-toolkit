"use client"
import { useState, useEffect, useRef } from "react"
import { useVideo, VideoInput, MediaError } from "../video/use-video"
import { BenchFrame } from "../bench-frame"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { Card } from "../ui/card"
import { Field, FieldLabel } from "../ui/field"
import { Amount } from "../codes/controls"
import { ChoiceRow } from "../inspector"
import { useObjectUrl } from "../use-image-job"
import { LoopField } from "./maker-page"
import { audioClock } from "@/core/engines/pcm"
import { runTool, type Result } from "@/core"
import { downloadResult } from "../pdf/use-document"
export function VideoGifPage() {
  const s = useVideo("video-to-gif"),
    { file, info } = s,
    [start, S] = useState(0),
    [len, L] = useState(3),
    [width, W] = useState(480),
    [fps, F] = useState(12),
    [colors, C] = useState("256"),
    [loop, B] = useState(true),
    [r, R] = useState<Result>(),
    [error, E] = useState(""),
    [stage, T] = useState(""),
    ac = useRef<AbortController | null>(null),
    u = useObjectUrl(r?.value as Blob),
    max = Math.max(0.001, Math.min(20, (info?.duration || 0) - start)),
    length = Math.min(len, max),
    w = Math.min(info?.width || 480, width),
    h = info ? Math.round((w * info.height) / info.width) : 0,
    frames = Math.max(1, Math.round(length * fps))
  useEffect(() => {
    R(undefined)
    E("")
    T("")
    return () => {
      ac.current?.abort()
      ac.current = null
    }
  }, [file, start, len, width, fps, colors, loop])
  useEffect(() => {
    S(0)
    L(3)
    W(480)
  }, [file])
  async function make() {
    if (!file || !info) return
    if (ac.current) {
      ac.current.abort()
      return
    }
    const c = new AbortController()
    ac.current = c
    T("Encoding…")
    E("")
    try {
      const res = await runTool(
        "video-to-gif",
        file,
        {
          start: Math.round(start * 1000) / 1000,
          length: Math.round(length * 1000) / 1000,
          width: w,
          fps,
          colors,
          loop,
        },
        {
          signal: c.signal,
          onItem: (i) => {
            if (!c.signal.aborted) T(i.name)
          },
        },
      )
      if (!c.signal.aborted) R(res)
    } catch (e) {
      if (!c.signal.aborted)
        E(e instanceof Error ? e.message : "Could not encode GIF.")
    } finally {
      if (ac.current === c) {
        T("")
        ac.current = null
      }
    }
  }
  return (
    <BenchFrame
      id="video-to-gif"
      status={
        stage || (info ? `${frames} frames at ${w} × ${h}` : "Open a video")
      }
      commands={
        file && (
          <>
            <Button size="sm" variant="outline" onClick={s.close}>
              Close
            </Button>
            <Button
              size="sm"
              disabled={!r}
              onClick={() => r && downloadResult(r.value, r.mime, r.filename)}
            >
              Download GIF
            </Button>
          </>
        )
      }
    >
      <MediaError error={s.error || error} />
      {!file ? (
        <VideoInput add={s.load} hint={s.hint} />
      ) : (
        <div className="audio-workspace analysis-workspace">
          <div className="gif-video-pair">
            <Card className="video-preview">{s.player()}</Card>
            <Card className="gif-result">
              {u ? (
                <img src={u} alt="Encoded GIF" />
              ) : (
                <small>The GIF preview appears here</small>
              )}
            </Card>
          </div>
          {info && (
            <Card className="audio-card">
              <div className="audio-times">
                <Field>
                  <FieldLabel htmlFor="gif-start">Start (seconds)</FieldLabel>
                  <Input
                    id="gif-start"
                    type="number"
                    step=".01"
                    min="0"
                    value={start}
                    onChange={(e) =>
                      S(
                        Math.max(
                          0,
                          Math.min(
                            info.duration - 0.01,
                            Number(e.target.value),
                          ),
                        ),
                      )
                    }
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      S(
                        Math.max(
                          0,
                          Math.min(
                            info.duration - 0.01,
                            s.v.current?.currentTime || 0,
                          ),
                        ),
                      )
                    }
                  >
                    Use current time
                  </Button>
                </Field>
                <Amount
                  label="Length"
                  min={Math.min(0.5, max)}
                  max={max}
                  step={0.1}
                  unit="s"
                  value={length}
                  change={L}
                />
                <Amount
                  label="Frame rate"
                  min={4}
                  max={25}
                  value={fps}
                  change={F}
                  unit="fps"
                />
                <Amount
                  label="Width"
                  min={Math.min(120, info.width)}
                  max={Math.min(1200, info.width)}
                  step={10}
                  value={w}
                  change={W}
                  unit="px"
                />
                <ChoiceRow
                  label="Colors"
                  values={["256", "128", "64"]}
                  value={colors}
                  set={C}
                />
                <LoopField loop={loop} change={B} />
              </div>
              <header>
                <Button onClick={() => void make()}>
                  {stage ? "Cancel" : "Make GIF"}
                </Button>
                <small>
                  {audioClock(start)} → {audioClock(start + length)} · {frames}{" "}
                  frames · roughly {((w * h * frames * 0.35) / 1024).toFixed(1)}{" "}
                  KB
                </small>
              </header>
            </Card>
          )}
        </div>
      )}
    </BenchFrame>
  )
}
