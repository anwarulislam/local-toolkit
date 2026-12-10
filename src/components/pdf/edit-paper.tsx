"use client"
import { useRef, useState, useEffect } from "react"
import { paintMark, type Mark } from "@/core/engines/pdf-edit"
import type { PdfDoc } from "@/core/engines/pdf-render"
import { useRenderedPage } from "./use-rendered-page"
export function EditPaper({
  doc,
  page,
  marks,
  tool,
  text,
  color,
  size,
  image,
  zoom,
  selected,
  select,
  change,
}: {
  doc: PdfDoc | null
  page: number
  marks: Mark[]
  tool: string
  text: string
  color: string
  size: number
  image: string
  zoom: number
  selected: number
  select: (i: number) => void
  change: (m: Mark[]) => void
}) {
  const view = useRenderedPage(doc, page, Math.min(zoom, 1.5)),
    canvas = useRef<HTMLCanvasElement>(null),
    drag = useRef<{ x: number; y: number; i: number; path: number[][] } | null>(
      null,
    ),
    [draft, D] = useState<Mark | null>(null)
  const width = view?.canvas?.width || 595,
    height = view?.canvas?.height || 842
  useEffect(() => {
    const dest = canvas.current
    if (!dest) return
    let active = true
    const buffer = document.createElement("canvas")
    buffer.width = width
    buffer.height = height
    const ctx = buffer.getContext("2d")!
    async function draw() {
      if (view?.canvas) ctx.drawImage(view.canvas, 0, 0)
      else {
        ctx.fillStyle = "#fff"
        ctx.fillRect(0, 0, width, height)
      }
      for (const [i, m] of marks.entries())
        await paintMark(
          ctx,
          draft && drag.current?.i === i ? draft : m,
          width,
          height,
        )
      if (draft && (drag.current?.i ?? -1) < 0)
        await paintMark(ctx, draft, width, height)
      const sel = draft || marks[selected]
      if (sel) {
        ctx.strokeStyle = "#4c77ff"
        ctx.setLineDash([4, 3])
        ctx.strokeRect(
          sel.x * width,
          sel.y * height,
          sel.w * width,
          sel.h * height,
        )
      }
      if (active) dest!.getContext("2d")!.drawImage(buffer, 0, 0)
    }
    void draw().catch(() => {})
    return () => {
      active = false
    }
  }, [width, height, view, marks, draft, selected])
  function point(e: React.PointerEvent<HTMLCanvasElement>) {
    const b = e.currentTarget.getBoundingClientRect()
    return {
      x: Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)),
      y: Math.min(1, Math.max(0, (e.clientY - b.top) / b.height)),
    }
  }
  function shape(
    e: React.PointerEvent<HTMLCanvasElement>,
    final = false,
  ): Mark | null {
    const d = drag.current
    if (!d) return null
    const p = point(e)
    if (d.i >= 0) {
      const r = marks[d.i]
      return {
        ...r,
        x: Math.max(0, Math.min(1 - r.w, r.x + p.x - d.x)),
        y: Math.max(0, Math.min(1 - r.h, r.y + p.y - d.y)),
      }
    }
    const draw = tool === "Draw" || (tool === "Signature" && !image && !text)
    if (draw) d.path.push([p.x, p.y])
    const xs = draw ? d.path.map((v) => v[0]) : [p.x, d.x],
      ys = draw ? d.path.map((v) => v[1]) : [p.y, d.y],
      x = Math.min(...xs),
      y = Math.min(...ys)
    let w = Math.max(...xs) - x,
      h = Math.max(...ys) - y
    if (
      final &&
      w < 0.004 &&
      h < 0.004 &&
      ["Text", "Comment", "Signature", "Image", "Replace text"].includes(tool)
    ) {
      w = Math.min(0.3, 1 - x)
      h = Math.min(0.07, 1 - y)
    }
    if (!w || !h) {
      if (!draw && tool !== "Line") return null
      w = Math.max(0.001, w)
      h = Math.max(0.001, h)
    }
    return {
      kind: draw ? "Draw" : tool,
      x,
      y,
      w: Math.min(w, 1 - x),
      h: Math.min(h, 1 - y),
      text,
      color: tool === "Highlight" && color === "#111111" ? "#ffd64d" : color,
      size,
      image: ["Signature", "Image"].includes(tool) ? image : undefined,
      points: draw
        ? d.path.map(([px, py]) => [(px - x) / w, (py - y) / h])
        : tool === "Line"
          ? [
              [(d.x - x) / w, (d.y - y) / h],
              [(p.x - x) / w, (p.y - y) / h],
            ]
          : undefined,
    }
  }
  return (
    <canvas
      aria-label="PDF page editing canvas"
      ref={canvas}
      width={width}
      height={height}
      className="mx-auto block touch-none border shadow-sm"
      style={{
        width: doc ? (width / Math.min(zoom, 1.5)) * zoom : 595 * zoom,
        maxWidth: zoom <= 1 ? "100%" : "none",
        cursor: tool === "Select" ? "move" : "crosshair",
      }}
      onPointerDown={(e) => {
        if (doc && !view?.canvas) return
        const p = point(e)
        const i =
          tool === "Select"
            ? marks.findLastIndex(
                (m) =>
                  p.x >= m.x &&
                  p.x <= m.x + m.w &&
                  p.y >= m.y &&
                  p.y <= m.y + m.h,
              )
            : -1
        select(i)
        if (tool === "Select" && i < 0) return
        drag.current = { ...p, i, path: [[p.x, p.y]] }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        if (drag.current) D(shape(e))
      }}
      onPointerCancel={() => {
        drag.current = null
        D(null)
      }}
      onPointerUp={(e) => {
        const d = drag.current,
          m = shape(e, true)
        drag.current = null
        D(null)
        if (!m || !d || m.w <= 0 || m.h <= 0) return
        if (d.i < 0) {
          change([...marks, m])
          select(marks.length)
        } else change(marks.map((v, i) => (i === d.i ? m : v)))
      }}
    />
  )
}
