"use client"
import { useState, useEffect, useMemo } from "react"
import {
  describeTool,
  type Options,
  type Spec,
  type Field as Definition,
} from "@/core"
import { byId } from "@/catalog"
import { Inspector } from "../inspector"
import { Button } from "../ui/button"
import { BenchFrame } from "../bench-frame"
import { audioClock } from "@/core/engines/pcm"
import {
  videoBox,
  formats,
  recordingType,
} from "@/core/engines/video-edit-specs"
import { useVideo, useVideoExport, VideoInput, MediaError } from "./use-video"
export function VideoEditorPage({ id }: { id: string }) {
  const spec = describeTool(id),
    state = useVideo(id),
    { info, file } = state,
    job = useVideoExport(id, file),
    defaults = useMemo(
      () => Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
      [spec],
    ),
    [o, O] = useState<Options>(defaults),
    [open, P] = useState(true),
    [supported, T] = useState(formats),
    [tip, H] = useState(true)
  useEffect(() => {
    const values = formats.filter((k) => recordingType(k))
    T(values)
    O({ ...defaults, format: values[0] || "WEBM" })
  }, [defaults, file])
  const duration = info?.duration || 0,
    end = Number(o.end) || duration,
    start = Number(o.start),
    box = info ? videoBox(info.width, info.height, o) : undefined,
    change = (k: string, v: string | number | boolean) => {
      if (k === "start" || k === "end") {
        if (v === "" || !Number.isFinite(+v)) return
        const n =
          k === "start"
            ? Math.min(Math.max(0, +v), Math.max(0, end - 0.05))
            : Math.max(Math.min(duration, start + 0.05), Math.min(duration, +v))
        v = Math.round(n * 1000) / 1000
        if (state.v.current) state.v.current.currentTime = v
      }
      O((p) => ({ ...p, [k]: v }))
    },
    view: Spec = {
      ...spec,
      fields: spec.fields
        .filter((f) => o.crop !== "Original" || !["x", "y"].includes(f.key))
        .map((f): Definition =>
          f.type === "number" && (f.key === "start" || f.key === "end")
            ? { ...f, max: duration, step: 0.05 }
            : f.type === "select" && f.key === "format"
              ? { ...f, choices: supported }
              : f,
        ),
    },
    note =
      id === "mute-video"
        ? "Select Remove audio before exporting."
        : id === "video-converter"
          ? "Available output formats depend on your browser’s encoder."
          : ["video-compress", "video-trim"].includes(id)
            ? "Encoding runs in real time. Keep this tab open during export."
            : ""
  return (
    <BenchFrame
      id={id}
      visual
      status={
        job.status ||
        (info && box
          ? `${info.width}×${info.height} → ${box.width}×${box.height} · ${audioClock(end - start)} clip${Number(o.speed) !== 1 ? " → " + audioClock((end - start) / Number(o.speed)) + " at " + o.speed + "×" : ""}`
          : "Open a video")
      }
      commands={
        file && (
          <>
            <Button size="sm" variant="outline" onClick={state.close}>
              Close
            </Button>
            <Button
              size="sm"
              disabled={!info || !supported.length}
              onClick={() => (job.status ? job.cancel() : void job.save(o))}
            >
              {job.status ? "Cancel export" : "Export"}
            </Button>
          </>
        )
      }
      inspector={
        info && (
          <Inspector
            name={byId.get(id)!.name}
            spec={view}
            visual
            options={{ ...o, end }}
            change={change}
            open={open}
            setOpen={P}
            wrapControls={(c) => (
              <>
                {c}
                <small className="p-3">
                  Output is {o.format}. Encoding takes about{" "}
                  {audioClock((end - start) / Number(o.speed))}.
                </small>
              </>
            )}
          />
        )
      }
    >
      <MediaError error={state.error || job.error} />
      {!file ? (
        <VideoInput add={state.load} hint={state.hint} />
      ) : (
        <div className="video-editor">
          {note && tip && (
            <div className="video-tip">
              <small>{note}</small>
              <Button
                size="icon-xs"
                variant="ghost"
                aria-label="Dismiss tip"
                onClick={() => H(false)}
              >
                ×
              </Button>
            </div>
          )}
          <div className="video-original">
            {state.player()}
            {box && info && o.crop !== "Original" && (
              <span
                className="video-crop-mark"
                style={{
                  left: (box.x / info.width) * 100 + "%",
                  top: (box.y / info.height) * 100 + "%",
                  width: (box.cw / info.width) * 100 + "%",
                  height: (box.ch / info.height) * 100 + "%",
                }}
              />
            )}
          </div>
        </div>
      )}
    </BenchFrame>
  )
}
