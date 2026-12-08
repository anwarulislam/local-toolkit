"use client"
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from "react"
import { Hand, Minus, Plus, Scan } from "lucide-react"
import { basePhoto, composite } from "@/core/engines/photo"
import {
  aspect,
  clamp,
  dragCrop,
  frameBox,
  full,
  type Point,
  type Size,
} from "@/core/engines/photo-geometry"
import {
  layer,
  oriented,
  textLayer,
  type Photo,
  type Layer,
  type Tool,
} from "@/core/engines/photo-model"
import { Button } from "../ui/button"

export type Update = (patch: Partial<Photo>, group?: string) => void
const handles = ["nw", "n", "ne", "e", "se", "s", "sw", "w"]
function hit(l: Layer, pt: Point) {
  const a = (-l.angle * Math.PI) / 180,
    dx = pt.x - l.x,
    dy = pt.y - l.y,
    x = (dx * Math.cos(a) - dy * Math.sin(a)) * (l.mirror ? -1 : 1),
    y = dx * Math.sin(a) + dy * Math.cos(a)
  if (l.kind === "Brush" || l.kind === "Eraser")
    return l.points.some((q) => Math.hypot(q.x - x, q.y - y) < l.stroke + 6)
  return (
    Math.abs(x) <= Math.abs(l.w) / 2 + l.stroke &&
    Math.abs(y) <= Math.abs(l.h) / 2 + l.stroke
  )
}
export function PhotoStage({
  bitmap,
  p,
  mode,
  update,
  index,
  select,
  choose,
  ink,
  weight,
}: {
  bitmap: ImageBitmap
  p: Photo
  mode: Tool
  update: Update
  index: number
  select: (i: number) => void
  choose: (m: Tool) => void
  ink: string
  weight: number
}) {
  const host = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    surface = useRef<HTMLDivElement>(null),
    [room, resize] = useState<Size>({ w: 1, h: 1 }),
    [zoom, setZoom] = useState(0),
    [pan, setPan] = useState({ x: 0, y: 0 }),
    [space, hold] = useState(false),
    [hand, setHand] = useState(false),
    crop = mode === "Crop",
    bounds = oriented({ w: bitmap.width, h: bitmap.height }, p),
    area = crop ? full(bounds) : p.crop,
    fit = Math.min((room.w - 58) / area.w, (room.h - 80) / area.h, 1),
    scale = zoom || Math.max(0.001, fit),
    w = area.w * scale,
    h = area.h * scale,
    drag = useRef<((dx: number, dy: number) => void) | null>(null),
    start = useRef({ x: 0, y: 0 }),
    serial = useRef(0)
  const base = useMemo(
    () => basePhoto(bitmap, p, 1800),
    [bitmap, p.transform, p.adjust, p.filter],
  )
  useLayoutEffect(() => {
    const el = host.current!,
      observer = new ResizeObserver(() =>
        resize({ w: el.clientWidth, h: el.clientHeight }),
      )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    setPan({ x: 0, y: 0 })
    setHand(false)
    setZoom(0)
  }, [crop, p.transform.turn])
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
        if (
          e.code === "Space" &&
          !(e.target as HTMLElement)?.closest(
            "input,button,textarea,[role=slider]",
          )
        ) {
          e.preventDefault()
          hold(true)
        }
      },
      release = () => hold(false)
    window.addEventListener("keydown", press)
    window.addEventListener("keyup", release)
    window.addEventListener("blur", release)
    return () => {
      window.removeEventListener("keydown", press)
      window.removeEventListener("keyup", release)
      window.removeEventListener("blur", release)
    }
  }, [])
  useLayoutEffect(() => {
    const el = canvas.current!,
      s = Math.min(1, 1800 / Math.max(area.w, area.h)),
      width = Math.max(1, Math.round(area.w * s)),
      height = Math.max(1, Math.round(area.h * s))
    el.width = width
    el.height = height
    const rendered = composite(base, p, full(bounds), area, width, height, crop)
    el.getContext("2d")!.drawImage(rendered, 0, 0)
  }, [
    base,
    p.layers,
    p.frame,
    p.border,
    p.mat,
    p.radius,
    area.x,
    area.y,
    area.w,
    area.h,
    crop,
  ])
  function begin(e: PointerEvent<HTMLDivElement>) {
    if (drag.current || e.button > 1) return
    const el = surface.current!,
      rect = el.getBoundingClientRect(),
      target = e.target as HTMLElement,
      group = "drag-" + ++serial.current,
      dx = e.clientX - rect.left,
      dy = e.clientY - rect.top
    e.currentTarget.setPointerCapture(e.pointerId)
    start.current = { x: e.clientX, y: e.clientY }
    if (space || hand || e.button === 1 || !el.contains(target)) {
      drag.current = (x, y) =>
        setPan({
          x: clamp(pan.x + x, -w / 2 - room.w / 3, w / 2 + room.w / 3),
          y: clamp(pan.y + y, -h / 2 - room.h / 3, h / 2 + room.h / 3),
        })
      return
    }
    if (crop) {
      const handle =
        target.closest<HTMLElement>("[data-handle]")?.dataset.handle
      if (!handle) return
      drag.current = (x, y) =>
        update(
          {
            crop: dragCrop(
              p.crop,
              bounds,
              handle,
              x / scale,
              y / scale,
              aspect(p.ratio, bounds),
            ),
          },
          group,
        )
      return
    }
    const frame = frameBox(w, h, p.frame, p.border),
      sx = frame.w / area.w,
      sy = frame.h / area.h,
      pt = { x: area.x + (dx - frame.x) / sx, y: area.y + (dy - frame.y) / sy }
    if (mode === "Select" || mode === "Layers") {
      const i = p.layers.findLastIndex((l) => !l.hidden && hit(l, pt))
      select(i)
      if (i < 0) return
      drag.current = (x, y) =>
        update(
          {
            layers: p.layers.map((l, j) =>
              j === i ? { ...l, x: l.x + x / sx, y: l.y + y / sy } : l,
            ),
          },
          group,
        )
      return
    }
    if (mode === "Adjust" || mode === "Frame" || mode === "Filters") return
    const item =
      mode === "Text"
        ? { ...textLayer(area, "Your text"), ...pt }
        : {
            ...layer(mode, pt, Math.min(area.w, area.h)),
            color: ink,
            stroke: weight,
          }
    select(p.layers.length)
    const add = (l: Layer) => update({ layers: [...p.layers, l] }, group)
    add(item)
    if (mode === "Text") {
      choose("Select")
      return
    }
    let points = item.points
    drag.current = (x, y) => {
      const u = x / sx,
        v = y / sy
      if (mode === "Brush" || mode === "Eraser") {
        points = [...points, { x: u, y: v }]
        add({ ...item, points })
      } else add({ ...item, x: pt.x + u / 2, y: pt.y + v / 2, w: u, h: v })
    }
  }
  function stop() {
    drag.current = null
  }
  function magnify(v: number) {
    if (!v) setHand(false)
    setZoom(v ? clamp(v, Math.min(0.01, fit), 8) : 0)
    setPan({ x: 0, y: 0 })
  }
  const box = p.crop
  const active = p.layers[index]
  return (
    <div className="photo-stage">
      <div
        className="photo-space"
        ref={host}
        data-pan={space || hand}
        onPointerDown={begin}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId))
            drag.current?.(
              e.clientX - start.current.x,
              e.clientY - start.current.y,
            )
        }}
        onPointerUp={stop}
        onPointerCancel={stop}
        onLostPointerCapture={stop}
      >
        <div
          ref={surface}
          className="photo-image"
          style={{
            width: w,
            height: h,
            left: (room.w - w) / 2 + pan.x,
            top: (room.h - h) / 2 + pan.y,
            cursor:
              mode === "Select" || mode === "Layers" ? "move" : "crosshair",
          }}
        >
          <canvas ref={canvas} aria-label="Photo preview" />
          {crop && (
            <>
              <div
                className="photo-mask"
                style={{
                  clipPath: `polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,${box.x * scale}px ${box.y * scale}px,${(box.x + box.w) * scale}px ${box.y * scale}px,${(box.x + box.w) * scale}px ${(box.y + box.h) * scale}px,${box.x * scale}px ${(box.y + box.h) * scale}px,${box.x * scale}px ${box.y * scale}px)`,
                }}
              />
              <div
                className="photo-selection"
                data-handle="move"
                role="group"
                tabIndex={0}
                aria-label="Move crop with arrow keys. Shift moves ten pixels."
                style={{
                  left: box.x * scale,
                  top: box.y * scale,
                  width: box.w * scale,
                  height: box.h * scale,
                }}
                onKeyDown={(e) => {
                  const n = e.shiftKey ? 10 : 1,
                    x =
                      e.key === "ArrowLeft"
                        ? -n
                        : e.key === "ArrowRight"
                          ? n
                          : 0,
                    y = e.key === "ArrowUp" ? -n : e.key === "ArrowDown" ? n : 0
                  if (!x && !y) return
                  e.preventDefault()
                  e.stopPropagation()
                  update({
                    crop: dragCrop(
                      box,
                      bounds,
                      (e.target as HTMLElement).dataset.handle || "move",
                      x,
                      y,
                      aspect(p.ratio, bounds),
                    ),
                  })
                }}
              >
                {handles.map((key) => (
                  <button
                    type="button"
                    key={key}
                    data-handle={key}
                    aria-label={
                      "Resize crop " + key.toUpperCase() + " with arrow keys"
                    }
                    style={{
                      left: key.includes("w")
                        ? 0
                        : key.includes("e")
                          ? "100%"
                          : "50%",
                      top: key.includes("n")
                        ? 0
                        : key.includes("s")
                          ? "100%"
                          : "50%",
                      cursor: key + "-resize",
                    }}
                  />
                ))}
                <output>
                  {box.w} × {box.h}
                </output>
              </div>
            </>
          )}
          {!crop && active && !active.hidden && mode === "Select" && (
            <span className="photo-selected">{active.kind} layer selected</span>
          )}
        </div>
      </div>
      <div className="photo-zoom" role="group" aria-label="Zoom">
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label="Pan image"
          title="Pan image"
          aria-pressed={hand}
          onClick={() => setHand(!hand)}
        >
          <Hand />
        </Button>
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label="Zoom out"
          onClick={() => magnify(scale / 1.25)}
        >
          <Minus />
        </Button>
        {[25, 50, 100, 200].map((n) => (
          <Button
            key={n}
            variant="ghost"
            size="xs"
            aria-pressed={zoom === n / 100}
            onClick={() => magnify(n / 100)}
          >
            {n}%
          </Button>
        ))}
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label="Zoom in"
          onClick={() => magnify(scale * 1.25)}
        >
          <Plus />
        </Button>
        <Button
          size="icon-sm"
          variant="ghost"
          title="Fit to screen"
          aria-label="Fit to screen"
          onClick={() => magnify(0)}
        >
          <Scan />
        </Button>
        <output>{Math.round(scale * 100)}%</output>
      </div>
    </div>
  )
}
