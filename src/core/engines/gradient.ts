import { channels } from "./style"
import { checkSize } from "./photo-geometry"
import type { Engine, Options } from "../types"
import type { Stop } from "./gradient-specs"
export function gradient(o: Options) {
  const stops: Stop[] = JSON.parse(String(o.stops))
  if (!Array.isArray(stops) || stops.length < 2 || stops.length > 32)
    throw new Error("Choose between 2 and 32 stops.")
  for (const stop of stops) {
    channels(stop.color)
    if (
      !Number.isFinite(stop.position) ||
      stop.position < 0 ||
      stop.position > 100
    )
      throw new Error("Invalid stop position.")
  }
  stops.sort((a, b) => a.position - b.position)
  const prefix =
      o.type === "Radial"
        ? "circle"
        : (o.type === "Conic" ? "from " : "") + o.angle + "deg",
    css =
      String(o.type).toLowerCase() +
      "-gradient(" +
      prefix +
      ", " +
      stops.map((s) => s.color + " " + s.position + "%").join(", ") +
      ")"
  return { stops, css }
}
export const runGradient: Engine = async (_, o) => {
  const { css, stops } = gradient(o)
  if (o.format === "CSS")
    return {
      value: "background: " + css + ";",
      filename: "gradient.css",
      mime: "text/css",
    }
  const w = Number(o.width),
    h = Number(o.height)
  checkSize(w, h)
  const c = new OffscreenCanvas(w, h),
    ctx = c.getContext("2d")!,
    theta = (Number(o.angle) * Math.PI) / 180,
    dx = Math.sin(theta),
    dy = -Math.cos(theta),
    half = (Math.abs(dx) * w + Math.abs(dy) * h) / 2
  const g =
    o.type === "Radial"
      ? ctx.createRadialGradient(
          w / 2,
          h / 2,
          0,
          w / 2,
          h / 2,
          Math.hypot(w, h) / 2,
        )
      : o.type === "Conic"
        ? ctx.createConicGradient(theta - Math.PI / 2, w / 2, h / 2)
        : ctx.createLinearGradient(
            w / 2 - dx * half,
            h / 2 - dy * half,
            w / 2 + dx * half,
            h / 2 + dy * half,
          )
  for (const s of stops) g.addColorStop(s.position / 100, s.color)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  return {
    value: await c.convertToBlob(),
    filename: "gradient.png",
    mime: "image/png",
  }
}
