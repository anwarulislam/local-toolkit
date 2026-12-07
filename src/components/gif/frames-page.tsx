"use client"
import { useState, useEffect } from "react"
import { useLocalFile } from "../use-local-file"
import { useObjectUrl } from "../use-image-job"
import { BenchFrame } from "../bench-frame"
import { FilePicker } from "../file-picker"
import { MediaError } from "../video/use-video"
import { Button } from "../ui/button"
import { Card } from "../ui/card"
import { downloadResult } from "../pdf/use-document"
import type { unpackGif } from "@/core/engines/gif"
type Info = Awaited<ReturnType<typeof unpackGif>>
export function GifFramesPage() {
  const state = useLocalFile("gif-frames", ".gif,image/gif"),
    file = state.file,
    [reply, R] = useState<{ file: File; g?: Info; error?: string }>(),
    g = reply?.file === file ? reply?.g : undefined,
    base = file?.name.replace(/\.[^.]+$/, "") || "image"
  useEffect(() => {
    if (!file) return
    const w = new Worker(new URL("../../core/gif-worker.ts", import.meta.url))
    w.onmessage = ({ data }) => {
      R({ file, ...data })
      w.terminate()
    }
    w.onerror = () => {
      R({ file, error: "Could not read these frames." })
      w.terminate()
    }
    w.postMessage({ id: "gif-frames", input: file })
    return () => w.terminate()
  }, [file])
  async function all() {
    if (!g) return
    const { zipGif } = await import("@/core/engines/gif")
    try {
      const b = await zipGif(g.frames, base)
      downloadResult(b, b.type, base + "-frames.zip")
    } catch (e) {
      if (file)
        R({
          file,
          g,
          error: e instanceof Error ? e.message : "Could not save frames.",
        })
    }
  }
  return (
    <BenchFrame
      id="gif-frames"
      status={
        g
          ? `${g.frames.length} frames · ${g.duration.toFixed(2)}s · ${g.width} × ${g.height}`
          : "Open a GIF"
      }
      commands={
        file && (
          <>
            <Button variant="outline" size="sm" onClick={state.close}>
              Close
            </Button>
            <Button size="sm" disabled={!g} onClick={() => void all()}>
              Download {g?.frames.length || ""} frames
            </Button>
          </>
        )
      }
    >
      <MediaError error={file === reply?.file ? reply?.error : undefined} />
      {!file ? (
        <div className="canvas-zone">
          {state.hint && <small>Choose {state.hint} again to continue.</small>}
          <FilePicker
            image
            label="Open GIF"
            title="Drop an animated GIF"
            description="Split the animation into individual PNG frames with timing information."
            accept=".gif,image/gif"
            onFiles={state.load}
          />
        </div>
      ) : g ? (
        <div className="audio-workspace analysis-workspace">
          <div className="audio-stats">
            {Object.entries({
              Frames: g.frames.length,
              Duration: g.duration.toFixed(2) + "s",
              Size: g.width + " × " + g.height,
              File:
                file.size < 1024
                  ? file.size + " B"
                  : (file.size / 1024).toFixed(1) + " KB",
            }).map(([k, v]) => (
              <Card key={k}>
                <small>{k}</small>
                <strong>{v}</strong>
              </Card>
            ))}
          </div>
          <div className="gif-grid">
            {g.frames.map((v, i) => (
              <Frame key={i} frame={v} i={i} base={base} />
            ))}
          </div>
        </div>
      ) : (
        <small>Reading frames…</small>
      )}
    </BenchFrame>
  )
}
function Frame({
  frame,
  i,
  base,
}: {
  frame: Info["frames"][number]
  i: number
  base: string
}) {
  const url = useObjectUrl(frame.blob)
  return (
    <Button
      variant="outline"
      className="gif-frame"
      aria-label={"Download frame " + (i + 1)}
      onClick={() =>
        downloadResult(
          frame.blob,
          "image/png",
          base + "-" + String(i + 1).padStart(3, "0") + ".png",
        )
      }
    >
      {url && <img src={url} alt="" />}
      <small>
        {i + 1} · {frame.delay}ms
      </small>
    </Button>
  )
}
