import type { Options } from "../types"
import { frameGeometry, frameProjection } from "./frame-geometry"
export const clamp = (n: number, a: number, b: number) =>
  Math.max(a, Math.min(b, n))
export function studioLayout(w: number, h: number, o: Options) {
  const g = frameGeometry(w, h, String(o.frame)),
    projection = frameProjection(g.fw, g.fh, o),
    pad = (g.fw * Number(o.padding)) / 100,
    caption = o.caption ? clamp(w * 0.055, 20, 120) : 0
  let width = Math.max(
      1,
      Math.round(projection.right - projection.left + 2 * pad),
    ),
    height = Math.max(
      1,
      Math.round(projection.bottom - projection.top + 2 * pad + caption),
    )
  if (o.aspect !== "Auto") {
    const [a, b] = String(o.aspect).split(":").map(Number)
    if ((width * b) / a < height) width = Math.round((height * a) / b)
    else height = Math.round((width * b) / a)
  }
  const scale = parseFloat(String(o.scale)),
    W = Math.max(1, Math.round(width * scale)),
    H = Math.max(1, Math.round(height * scale))
  if (!Number.isFinite(W * H) || W * H > 32000000 || Math.max(W, H) > 16384)
    throw new Error(
      "Canvas exceeds the 32 MP or 16,384 px limit. Reduce the export scale.",
    )
  return { ...g, width, height, W, H, caption, pad, projection }
}
export function sourcePoint(
  x: number,
  y: number,
  w: number,
  h: number,
  o: Options,
) {
  const g = studioLayout(w, h, o),
    p = g.projection.inverse(
      (x - 0.5) * g.width + g.projection.centerX,
      (y - 0.5) * g.height +
        g.projection.centerY -
        (o.position === "Top" ? g.caption : -g.caption) / 2,
    ),
    px = (p.x + g.fw / 2 - g.dx) / w,
    py = (p.y + g.fh / 2 - g.dy) / h
  return px >= 0 && px <= 1 && py >= 0 && py <= 1
    ? { x: px * 100, y: py * 100 }
    : null
}
