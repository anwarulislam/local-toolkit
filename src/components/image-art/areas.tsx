"use client"
import { useRef, useState } from "react"
import type { Area } from "@/core/engines/image-review"
export function AreaStage({
  src,
  areas,
  mode,
  strength,
  change,
  selected,
  select,
  overlay = false,
}: {
  src: string
  areas: Area[]
  mode: string
  strength: number
  change: (rows: Area[]) => void
  selected: number
  select: (n: number) => void
  overlay?: boolean
}) {
  const drag = useRef<{ x: number; y: number; i: number } | null>(null),
    [draft, set] = useState<Area | null>(null)
  const point = (e: React.PointerEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect()
    return {
      x: Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)),
      y: Math.max(0, Math.min(1, (e.clientY - b.top) / b.height)),
    }
  }
  function region(e: React.PointerEvent<HTMLDivElement>): Area | null {
    const d = drag.current
    if (!d) return null
    const p = point(e)
    if (d.i >= 0) {
      const r = areas[d.i]
      return {
        ...r,
        x: Math.min(1 - r.w, Math.max(0, r.x + p.x - d.x)),
        y: Math.min(1 - r.h, Math.max(0, r.y + p.y - d.y)),
      }
    }
    return {
      x: Math.min(d.x, p.x),
      y: Math.min(d.y, p.y),
      w: Math.abs(d.x - p.x),
      h: Math.abs(d.y - p.y),
      mode,
      strength,
    }
  }
  return (
    <div
      className="relative mx-auto w-fit max-w-full touch-none select-none"
      onPointerDown={(e) => {
        const p = point(e)
        const i =
          mode === "Select"
            ? areas.findLastIndex(
                (r) =>
                  p.x >= r.x &&
                  p.x <= r.x + r.w &&
                  p.y >= r.y &&
                  p.y <= r.y + r.h,
              )
            : -1
        if (mode === "Select") {
          select(i)
          if (i < 0) return
        }
        drag.current = { ...p, i }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => set(region(e))}
      onPointerCancel={() => {
        drag.current = null
        set(null)
      }}
      onPointerUp={(e) => {
        const r = region(e),
          d = drag.current
        drag.current = null
        set(null)
        if (!r || !d || r.w < 0.001 || r.h < 0.001) return
        if (d.i >= 0) change(areas.map((v, i) => (i === d.i ? r : v)))
        else {
          change([...areas, r])
          select(areas.length)
        }
      }}
    >
      <img
        src={src}
        alt="Drag on the preview to mark an area"
        draggable={false}
        className="block max-h-[65vh] max-w-full"
      />
      {areas.concat(draft ? [draft] : []).map((r, i) => (
        <span
          key={i}
          className="pointer-events-none absolute"
          style={{
            left: r.x * 100 + "%",
            top: r.y * 100 + "%",
            width: r.w * 100 + "%",
            height: r.h * 100 + "%",
            background:
              (overlay || i === areas.length) && r.mode === "Black box"
                ? "black"
                : undefined,
            border:
              i === selected || i === areas.length
                ? "2px dashed #5186fe"
                : undefined,
          }}
        />
      ))}
    </div>
  )
}
