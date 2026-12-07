"use client"
import { useState } from "react"
import { BenchFrame } from "../bench-frame"
import { Button } from "../ui/button"
import { Card } from "../ui/card"
import { Amount } from "../codes/controls"
import { ChoiceRow } from "../inspector"
import { useVideo, useVideoExport, VideoInput, MediaError } from "./use-video"
import { audioClock } from "@/core/engines/pcm"
import { frameModes } from "@/core/engines/video-frames-specs"
export function VideoFramePage({ id }: { id: string }) {
  const state = useVideo(id),
    { file, info } = state,
    job = useVideoExport(id, file),
    [mode, M] = useState(
      id === "video-thumbnails" ? frameModes[2] : frameModes[0],
    ),
    [format, F] = useState("JPEG"),
    [frames, N] = useState(12),
    [columns, C] = useState(4)
  return (
    <BenchFrame
      id={id}
      status={
        job.status ||
        (info
          ? info.width + " × " + info.height + " · " + audioClock(info.duration)
          : "Open a video")
      }
      commands={
        file && (
          <Button size="sm" variant="outline" onClick={state.close}>
            Close
          </Button>
        )
      }
    >
      <MediaError error={state.error || job.error} />
      {!file ? (
        <VideoInput add={state.load} hint={state.hint} />
      ) : (
        <div className="video-inspection">
          <Card className="video-preview">{state.player()}</Card>
          {info && (
            <div className="video-frame-options">
              <div className="audio-stats">
                {Object.entries({
                  Resolution: info.width + " × " + info.height,
                  Duration: audioClock(info.duration),
                  Aspect: (info.width / info.height).toFixed(3),
                  Size: (file.size / 1024).toFixed(1) + " KB",
                  "Avg. bitrate":
                    Math.round((file.size * 8) / info.duration / 1000) +
                    " kbps",
                  Type: file.type || "Video",
                }).map(([k, v]) => (
                  <Card key={k}>
                    <small>{k}</small>
                    <strong>{v}</strong>
                  </Card>
                ))}
              </div>
              <Card className="audio-card">
                <ChoiceRow
                  label="Capture"
                  values={frameModes}
                  value={mode}
                  set={M}
                />
                <ChoiceRow
                  label="Image format"
                  values={["JPEG", "PNG"]}
                  value={format}
                  set={F}
                />
                {mode !== frameModes[0] && (
                  <>
                    <Amount
                      label="Frames"
                      min={2}
                      max={300}
                      value={frames}
                      change={N}
                    />
                    {mode === frameModes[2] && (
                      <Amount
                        label="Columns"
                        min={1}
                        max={10}
                        value={columns}
                        change={C}
                      />
                    )}
                    <small>
                      Evenly spaced every {audioClock(info.duration / frames)}.
                    </small>
                  </>
                )}
                <Button
                  onClick={() =>
                    job.status
                      ? job.cancel()
                      : void job.save({
                          mode,
                          format,
                          frames,
                          columns,
                          time:
                            Math.round(
                              (state.v.current?.currentTime || 0) * 1000,
                            ) / 1000,
                        })
                  }
                >
                  {job.status
                    ? "Cancel export"
                    : mode === frameModes[0]
                      ? "Save current frame"
                      : mode === frameModes[1]
                        ? "Extract " + frames + " frames"
                        : "Make thumbnail sheet"}
                </Button>
              </Card>
            </div>
          )}
        </div>
      )}
    </BenchFrame>
  )
}
