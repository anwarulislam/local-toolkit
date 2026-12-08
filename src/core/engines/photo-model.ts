import { full, type Box, type Size, type Point } from "./photo-geometry"
import { adjustments, looks } from "./photo-specs"
export type Tool =
  | "Select"
  | "Crop"
  | "Adjust"
  | "Filters"
  | "Frame"
  | "Layers"
  | "Text"
  | "Rectangle"
  | "Ellipse"
  | "Arrow"
  | "Line"
  | "Brush"
  | "Eraser"
export type Layer = Box & {
  kind:
    | Exclude<
        Tool,
        "Select" | "Crop" | "Adjust" | "Filters" | "Frame" | "Layers"
      >
    | "Image"
  points: Point[]
  color: string
  stroke: number
  text: string
  font: string
  weight: number
  italic: boolean
  outline: boolean
  shadow: boolean
  background: boolean
  align: CanvasTextAlign
  bitmap?: ImageBitmap
  angle: number
  mirror: boolean
  hidden: boolean
  opacity: number
}
export const neutral = () =>
  Object.fromEntries(adjustments.map((k) => [k, 0])) as Record<
    (typeof adjustments)[number],
    number
  >
export const original = () => ({
  turn: 0,
  flipX: false,
  flipY: false,
  straighten: 0,
  vertical: 0,
  horizontal: 0,
})
export function newPhoto(size: Size) {
  return {
    transform: original(),
    crop: full(size),
    ratio: "Free",
    adjust: neutral(),
    filter: "Original" as keyof typeof looks,
    frame: "None",
    border: 4,
    radius: 0,
    mat: "#ffffff",
    layers: [] as Layer[],
  }
}
export type Photo = ReturnType<typeof newPhoto>
export function oriented(size: Size, p: Photo) {
  return p.transform.turn % 2 ? { w: size.h, h: size.w } : size
}
export function layer(kind: Layer["kind"], at: Point, unit: number): Layer {
  return {
    ...at,
    w: 1,
    h: 1,
    kind,
    points: [{ x: 0, y: 0 }],
    color: "#ef4444",
    stroke: Math.max(1, Math.round(unit / 150)),
    text: "Your text",
    font: "sans-serif",
    weight: 700,
    italic: false,
    outline: false,
    shadow: false,
    background: false,
    align: "center",
    angle: 0,
    mirror: false,
    hidden: false,
    opacity: 100,
  }
}
export function textLayer(b: Box, text: string) {
  const side = Math.min(b.w, b.h)
  return {
    ...layer("Text", { x: b.x + b.w / 2, y: b.y + b.h / 2 }, side),
    w: b.w * 0.7,
    h: Math.max(1, Math.round(side * 0.12)),
    text,
    color: "#ffffff",
    shadow: true,
  }
}
export type Turn = "left" | "right" | "horizontal" | "vertical"
export function turnPhoto(p: Photo, size: Size, action: Turn): Photo {
  const { w, h } = oriented(size, p),
    c = p.crop,
    t = p.transform,
    right = action === "right",
    left = action === "left",
    x = action === "horizontal"
  const transform =
    right || left
      ? {
          ...t,
          turn: (t.turn + (right ? 1 : 3)) % 4,
          flipX: t.flipY,
          flipY: t.flipX,
          vertical: (right ? 1 : -1) * t.horizontal,
          horizontal: (right ? -1 : 1) * t.vertical,
        }
      : {
          ...t,
          flipX: x ? !t.flipX : t.flipX,
          flipY: x ? t.flipY : !t.flipY,
          straighten: -t.straighten,
          vertical: x ? t.vertical : -t.vertical,
          horizontal: x ? -t.horizontal : t.horizontal,
        }
  const crop = right
    ? { x: h - c.y - c.h, y: c.x, w: c.h, h: c.w }
    : left
      ? { x: c.y, y: w - c.x - c.w, w: c.h, h: c.w }
      : x
        ? { ...c, x: w - c.x - c.w }
        : { ...c, y: h - c.y - c.h }
  const layers = p.layers.map((l) =>
    right
      ? { ...l, x: h - l.y, y: l.x, angle: l.angle + 90 }
      : left
        ? { ...l, x: l.y, y: w - l.x, angle: l.angle - 90 }
        : {
            ...l,
            x: x ? w - l.x : l.x,
            y: x ? l.y : h - l.y,
            mirror: !l.mirror,
            angle: (x ? 0 : 180) - l.angle,
          },
  )
  const ratio =
    (left || right) && p.ratio.includes(":")
      ? p.ratio.split(":").reverse().join(":")
      : p.ratio
  return { ...p, transform, crop, layers, ratio }
}
export function resetGeometry(p: Photo, size: Size) {
  let next = p
  if (p.transform.flipX) next = turnPhoto(next, size, "horizontal")
  if (p.transform.flipY) next = turnPhoto(next, size, "vertical")
  while (next.transform.turn) next = turnPhoto(next, size, "left")
  return { ...next, transform: original(), crop: full(size), ratio: "Free" }
}
