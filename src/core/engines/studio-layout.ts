import type { Options } from "../types"
export const clamp = (x: number, a: number, b: number) =>
  Math.max(a, Math.min(b, x))
export function studioLayout(w: number, h: number, o: Options) {
  const unit = clamp(w * 0.035, 12, 64),
    frame = String(o.frame),
    border =
      frame === "Phone" ? unit * 0.4 : frame === "Laptop" ? unit * 0.22 : 0
  const bar = ["Browser", "Windows", "macOS"].includes(frame) ? unit : 0,
    foot = frame === "Laptop" ? unit * 0.45 : 0
  const fw = w + 2 * border,
    fh = h + 2 * border + bar + foot,
    pad = Math.round((Math.min(w, h) * Number(o.padding)) / 100),
    rad = (Number(o.rotate) * Math.PI) / 180
  const cos = Math.abs(Math.cos(rad)),
    sin = Math.abs(Math.sin(rad)),
    caption = o.caption ? clamp(w * 0.055, 20, 120) : 0
  let width = Math.ceil(fw * cos + fh * sin + 2 * pad),
    height = Math.ceil(fh * cos + fw * sin + 2 * pad + caption)
  if (o.aspect !== "Auto") {
    const [a, b] = String(o.aspect).split(":").map(Number)
    if ((width * b) / a < height) width = Math.ceil((height * a) / b)
    else height = Math.ceil((width * b) / a)
  }
  const scale = parseFloat(String(o.scale)),
    W = Math.max(1, Math.round(width * scale)),
    H = Math.max(1, Math.round(height * scale))
  if (!Number.isFinite(W * H) || W * H > 32000000 || Math.max(W, H) > 16384)
    throw new Error(
      "Canvas exceeds the 32 MP or 16,384 px limit. Reduce the export scale.",
    )
  return { width, height, W, H, unit, bar, border, fw, fh, pad, rad, caption }
}
// Convert a relative point on the final image to coordinates in the source screenshot.
export function sourcePoint(
  x: number,
  y: number,
  w: number,
  h: number,
  options: Options,
) {
  const g = studioLayout(w, h, options),
    dx = (x - 0.5) * g.width,
    dy =
      (y - 0.5) * g.height -
      (options.position === "Top" ? g.caption : -g.caption) / 2
  const px =
    (Math.cos(g.rad) * dx + Math.sin(g.rad) * dy + g.fw / 2 - g.border) / w
  const py =
    (-Math.sin(g.rad) * dx +
      Math.cos(g.rad) * dy +
      g.fh / 2 -
      g.border -
      g.bar) /
    h
  return px >= 0 && px <= 1 && py >= 0 && py <= 1
    ? { x: px * 100, y: py * 100 }
    : null
}
