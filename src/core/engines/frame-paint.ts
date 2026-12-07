import type { Options } from "../types"
import type { FrameGeometry } from "./frame-geometry"
export function deviceLayer(
  g: FrameGeometry,
  image: OffscreenCanvas | ImageBitmap,
  o: Options,
) {
  const { fw, fh, w, h, bar, wing, foot, dy, dx, frame } = g,
    canvas = new OffscreenCanvas(Math.ceil(fw), Math.ceil(fh)),
    c = canvas.getContext("2d")!,
    dark = o.theme === "Dark",
    radius = Number(o.radius),
    body = dark ? "#151517" : "#e8e9ed",
    ink = dark ? "#d5d7db" : "#3d4047"
  function rect(x: number, y: number, w: number, h: number, r: number) {
    c.beginPath()
    c.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)))
  }
  function disk(x: number, y: number, r: number, color: string) {
    c.beginPath()
    c.arc(x, y, r, 0, 2 * Math.PI)
    c.fillStyle = color
    c.fill()
  }
  if (frame === "Laptop") {
    rect(wing, 0, fw - 2 * wing, fh - foot, Math.max(4, radius))
    c.fillStyle = body
    c.fill()
    const grad = c.createLinearGradient(0, fh - foot, 0, fh)
    grad.addColorStop(0, dark ? "#5c5d63" : "#d5d6db")
    grad.addColorStop(1, dark ? "#333439" : "#9597a0")
    rect(0, fh - foot, fw, foot, foot * 0.5)
    c.fillStyle = grad
    c.fill()
    rect(fw * 0.42, fh - foot, fw * 0.16, foot * 0.36, foot * 0.18)
    c.fillStyle = dark ? "#292a2d" : "#999ca5"
    c.fill()
  } else if (frame === "Phone") {
    rect(0, 0, fw, fh, Math.max(10, Math.min(w, h) * 0.13))
    c.fillStyle = dark ? "#0b0b0c" : "#e1e2e5"
    c.fill()
  } else if (bar) {
    rect(0, 0, fw, fh, radius)
    c.fillStyle = dark ? "#26272b" : "#ededf0"
    c.fill()
  }
  c.save()
  rect(
    dx,
    dy,
    w,
    h,
    bar
      ? 0
      : frame === "Phone"
        ? Math.max(4, Math.min(w, h) * 0.084)
        : frame === "Laptop"
          ? Math.min(radius, 5)
          : radius,
  )
  c.clip()
  c.drawImage(image, dx, dy, w, h)
  c.restore()
  if (frame === "Phone") {
    const pill = Math.min(w * 0.24, 95)
    rect(
      fw / 2 - pill / 2,
      dy + Math.min(h * 0.035, 14),
      pill,
      Math.min(h * 0.047, 18),
      20,
    )
    c.fillStyle = "#111"
    c.fill()
  }
  if (bar) {
    if (frame === "Windows") {
      c.font = Math.round(bar * 0.42) + "px sans-serif"
      c.fillStyle = ink
      c.textBaseline = "middle"
      c.textAlign = "right"
      c.fillText("–    □    ×", fw - bar * 0.3, bar / 2)
    } else {
      ;["#ff6259", "#ffbd2e", "#2acb42"].forEach((col, i) =>
        disk(bar * (0.54 + i * 0.49), bar / 2, bar * 0.16, col),
      )
      if (frame === "Browser") {
        const bw = Math.min(w * 0.53, bar * 11),
          bx = Math.max(bar * 1.98, (w - bw) / 2)
        rect(bx, bar * 0.21, Math.min(bw, w - bx - 2), bar * 0.58, bar * 0.3)
        c.fillStyle = dark ? "#3e3f45" : "#fff"
        c.fill()
        c.textAlign = "center"
        c.textBaseline = "middle"
        c.fillStyle = ink
        c.font = bar * 0.27 + "px sans-serif"
        c.fillText(String(o.address ?? ""), bx + bw / 2, bar * 0.5, bw * 0.86)
      }
    }
  }
  return canvas
}
