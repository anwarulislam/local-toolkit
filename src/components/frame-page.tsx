"use client"
import { useState, useMemo, useEffect } from "react"
import { VisualStage } from "./visual-stage"
import { useImageJob } from "./use-image-job"
import { describeTool, type Options } from "@/core"
import { sourcePoint } from "@/core/engines/studio-layout"
import { readMarks } from "@/core/engines/annotations"
import { downloadResult } from "./pdf/use-document"
export function FramePage({ id }: { id: string }) {
  const spec = describeTool(id),
    defaults = useMemo(
      () => Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
      [spec],
    ),
    [history, setHistory] = useState<{
      past: Options[]
      now: Options
      future: Options[]
    }>({ past: [], now: defaults, future: [] }),
    [open, setOpen] = useState(false),
    [mode, setMode] = useState("Design"),
    [selected, setSelected] = useState(0),
    o = history.now,
    job = useImageJob(id, o),
    marks = useMemo(() => readMarks(String(o.annotations)), [o.annotations])
  useEffect(() => {
    setHistory({ past: [], now: defaults, future: [] })
    setMode("Design")
    setSelected(0)
    setOpen(!!job.file && !matchMedia("(max-width:760px)").matches)
  }, [job.file, defaults])
  const patch = (values: Options) =>
    setHistory((h) => ({
      past: [...h.past.slice(-39), h.now],
      now: { ...h.now, ...values },
      future: [],
    }))
  function travel(back: boolean) {
    setHistory((h) => {
      if ((back && !h.past.length) || (!back && !h.future.length)) return h
      return back
        ? {
            past: h.past.slice(0, -1),
            now: h.past.at(-1)!,
            future: [h.now, ...h.future],
          }
        : {
            past: [...h.past, h.now],
            now: h.future[0],
            future: h.future.slice(1),
          }
    })
  }
  function locate(e: React.PointerEvent<HTMLImageElement>) {
    if (mode === "Design" || !marks.length || !job.result?.metrics) return
    const im = e.currentTarget,
      rect = im.getBoundingClientRect(),
      scale = Math.min(
        rect.width / im.naturalWidth,
        rect.height / im.naturalHeight,
      ),
      dw = im.naturalWidth * scale,
      dh = im.naturalHeight * scale,
      pt = sourcePoint(
        (e.clientX - rect.left - (rect.width - dw) / 2) / dw,
        (e.clientY - rect.top - (rect.height - dh) / 2) / dh,
        Number(job.result.metrics["Source width"]),
        Number(job.result.metrics["Source height"]),
        o,
      )
    if (!pt) return
    if (mode === "Select") {
      const i = marks.reduce(
        (hit, m, i) =>
          pt.x >= m.x && pt.y >= m.y && pt.x <= m.x + m.w && pt.y <= m.y + m.h
            ? i
            : hit,
        -1,
      )
      if (i >= 0) {
        setSelected(i)
        return
      }
    }
    const ix = Math.min(selected, marks.length - 1)
    patch({
      annotations: JSON.stringify(
        marks.map((m, i) =>
          i === ix
            ? {
                ...m,
                x: Math.max(0, Math.min(100 - m.w, Math.round(pt.x - m.w / 2))),
                y: Math.max(0, Math.min(100 - m.h, Math.round(pt.y - m.h / 2))),
              }
            : m,
        ),
      ),
    })
  }
  return (
    <VisualStage
      id={id}
      spec={spec}
      reopen={job.hint}
      file={job.file}
      source={job.source ?? ""}
      output={job.output ?? ""}
      options={o}
      patch={patch}
      change={(k, v) => patch({ [k]: v })}
      result={job.result ?? null}
      busy={job.busy}
      error={job.error ?? ""}
      load={job.load}
      clear={job.clear}
      download={() => {
        if (job.result)
          downloadResult(job.result.value, job.result.mime, job.result.filename)
      }}
      undo={() => travel(true)}
      redo={() => travel(false)}
      canUndo={!!history.past.length}
      canRedo={!!history.future.length}
      open={open}
      setOpen={setOpen}
      marks={marks}
      markIndex={selected}
      setIndex={setSelected}
      mode={mode}
      setMode={setMode}
      onPosition={locate}
      sourceSize={
        job.result?.metrics
          ? {
              w: Number(job.result.metrics["Source width"]),
              h: Number(job.result.metrics["Source height"]),
            }
          : null
      }
    />
  )
}
