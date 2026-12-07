"use client"
import { useRef, useState, useEffect } from "react"
import { useObjectUrl } from "../use-image-job"
import { useLocalFile } from "../use-local-file"
import { videoAccept } from "@/core/engines/video-frames-specs"
import { metadata, type VideoInfo } from "@/core/engines/video-source"
import { FilePicker, Shortcut } from "../file-picker"
import { Alert, AlertDescription } from "../ui/alert"
import { downloadResult } from "../pdf/use-document"
import type { Options } from "@/core/types"
import { runTool } from "@/core"
export function useVideo(id: string) {
  const state = useLocalFile(id, videoAccept),
    url = useObjectUrl(state.file),
    [reply, R] = useState<{ file: File; info?: VideoInfo; error?: string }>(),
    v = useRef<HTMLVideoElement>(null)
  const info = state.file === reply?.file ? reply?.info : undefined,
    error = state.file === reply?.file ? reply?.error : undefined
  return {
    ...state,
    info,
    error,
    url,
    v,
    player: (changed?: (time: number) => void) => (
      <video
        aria-label="Video preview"
        controls
        preload="auto"
        playsInline
        ref={v}
        src={url || undefined}
        onTimeUpdate={(e) => changed?.(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          if (state.file)
            try {
              R({ file: state.file, info: metadata(e.currentTarget) })
            } catch (err) {
              R({
                file: state.file,
                error: err instanceof Error ? err.message : "Unreadable video.",
              })
            }
        }}
        onError={() => {
          if (state.file && url)
            R({
              file: state.file,
              error: "The browser could not decode this video.",
            })
        }}
      />
    ),
  }
}
export function VideoInput({
  add,
  hint,
}: {
  add: (f: File[]) => void
  hint: string
}) {
  return (
    <div className="canvas-zone">
      {hint && <small>Choose {hint} again to continue.</small>}
      <FilePicker
        label="Open local video"
        title="Drop a video file"
        accept={videoAccept}
        description="Open a video from your device to preview it and choose export options."
        onFiles={add}
      >
        <span className="paste-hint">
          or paste <Shortcut letter="V" />
        </span>
      </FilePicker>
    </div>
  )
}
export function useVideoExport(id: string, file: File | null) {
  const task = useRef<AbortController | null>(null),
    [status, S] = useState(""),
    [error, E] = useState("")
  useEffect(() => {
    E("")
    S("")
    return () => {
      task.current?.abort()
      task.current = null
    }
  }, [file])
  const save = async (o: Options) => {
    if (!file || task.current) return
    const c = new AbortController()
    task.current = c
    E("")
    S("Exporting…")
    try {
      const r = await runTool(id, file, o, {
        signal: c.signal,
        onItem: (i) => {
          if (!c.signal.aborted) S(i.name)
        },
      })
      if (!c.signal.aborted) downloadResult(r.value, r.mime, r.filename)
    } catch (e) {
      if (!c.signal.aborted)
        E(e instanceof Error ? e.message : "Could not export this video.")
    } finally {
      if (task.current === c) {
        task.current = null
        S("")
      }
    }
  }
  return { save, status, cancel: () => task.current?.abort(), error }
}
export function MediaError({ error }: { error?: string }) {
  return error ? (
    <Alert>
      <AlertDescription>{error}</AlertDescription>
    </Alert>
  ) : null
}
