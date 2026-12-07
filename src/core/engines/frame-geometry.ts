import type { Options } from "../types"
export type FrameGeometry = ReturnType<typeof frameGeometry>
export function frameGeometry(w: number, h: number, frame: string) {
  const bezel =
      frame === "Phone"
        ? Math.max(10, Math.round(w * 0.035))
        : frame === "Laptop"
          ? Math.max(12, Math.round(w * 0.028))
          : 0,
    wing = frame === "Laptop" ? Math.round(w * 0.07) : 0,
    bar =
      frame === "Browser"
        ? Math.max(28, Math.round(w * 0.045))
        : frame === "Windows"
          ? Math.max(24, Math.round(w * 0.034))
          : frame === "macOS"
            ? Math.max(22, Math.round(w * 0.032))
            : 0,
    dx = bezel + wing,
    dy = (frame === "Laptop" ? bezel * 1.2 : bezel) + bar,
    foot = frame === "Laptop" ? w * 0.045 : 0
  return {
    w,
    h,
    frame,
    bezel,
    wing,
    bar,
    dx,
    dy,
    foot,
    fw: w + 2 * dx,
    fh: h + dy + (frame === "Laptop" ? bezel * 1.2 : bezel) + foot,
  }
}
// Perspective projection of the screenshot plane. Its inverse also maps editing gestures back onto the source.
export function frameProjection(w: number, h: number, o: Options) {
  const rad = (v: number) => (v * Math.PI) / 180,
    z = rad(Number(o.rotate) || 0),
    x = rad(Number(o.tiltX) || 0),
    y = rad(Number(o.tiltY) || 0),
    cz = Math.cos(z),
    sz = Math.sin(z),
    cx = Math.cos(x),
    sx = Math.sin(x),
    cy = Math.cos(y),
    sy = Math.sin(y),
    distance = Math.max(w, h) * 2.5,
    a = cz * cy - sz * sx * sy,
    b = -sz * cx,
    c = sz * cy + cz * sx * sy,
    d = cz * cx,
    e = (cx * sy) / distance,
    f = -sx / distance
  const project = (x: number, y: number) => {
    const p = 1 + e * x + f * y
    return { x: (a * x + b * y) / p, y: (c * x + d * y) / p }
  }
  const corners = [
    project(-w / 2, -h / 2),
    project(w / 2, -h / 2),
    project(w / 2, h / 2),
    project(-w / 2, h / 2),
  ]
  const left = Math.min(...corners.map((p) => p.x)),
    right = Math.max(...corners.map((p) => p.x)),
    top = Math.min(...corners.map((p) => p.y)),
    bottom = Math.max(...corners.map((p) => p.y))
  function inverse(x: number, y: number) {
    const A = a - x * e,
      B = b - x * f,
      C = c - y * e,
      D = d - y * f,
      det = A * D - B * C
    return { x: (x * D - y * B) / det, y: (A * y - C * x) / det }
  }
  return {
    project,
    inverse,
    left,
    right,
    top,
    bottom,
    centerX: (left + right) / 2,
    centerY: (top + bottom) / 2,
  }
}
