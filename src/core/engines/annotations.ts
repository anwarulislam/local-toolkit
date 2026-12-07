export const markTypes = [
  "Box",
  "Highlight",
  "Arrow",
  "Text",
  "Cover",
  "Pixelate",
] as const
export type Mark = {
  type: (typeof markTypes)[number]
  x: number
  y: number
  w: number
  h: number
  color: string
  text: string
}
export function readMarks(json: string): Mark[] {
  if (json.length > 40000) throw new Error("Annotation data is too large.")
  const marks: unknown = JSON.parse(json)
  if (
    !Array.isArray(marks) ||
    marks.length > 40 ||
    !marks.every(
      (a: Mark) =>
        a &&
        markTypes.includes(a.type) &&
        [a.x, a.y, a.w, a.h].every(
          (n) =>
            typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 100,
        ) &&
        a.w >= 1 &&
        a.h >= 1 &&
        a.x + a.w <= 100.001 &&
        a.y + a.h <= 100.001 &&
        typeof a.color === "string" &&
        /^#[\da-f]{6}$/i.test(a.color) &&
        typeof a.text === "string" &&
        a.text.length <= 180,
    )
  )
    throw new Error("Use up to 40 valid annotations within the image.")
  return marks
}
export function paintMarks(bitmap: ImageBitmap, marks: Mark[]) {
  if (!marks.length) return bitmap
  const { width: w, height: h } = bitmap
  if (w * h > 32000000 || Math.max(w, h) > 16384)
    throw new Error("Annotated source exceeds the 32 MP or 16,384 px limit.")
  const canvas = new OffscreenCanvas(w, h),
    ctx = canvas.getContext("2d")!
  ctx.drawImage(bitmap, 0, 0)
  for (const m of marks) {
    const x = (m.x * w) / 100,
      y = (m.y * h) / 100,
      bw = (m.w * w) / 100,
      bh = (m.h * h) / 100
    ctx.save()
    ctx.strokeStyle = ctx.fillStyle = m.color
    ctx.lineWidth = Math.max(1, Math.min(w, h) * 0.006)
    ctx.lineJoin = "round"
    if (m.type === "Box") ctx.strokeRect(x, y, bw, bh)
    if (m.type === "Highlight" || m.type === "Cover") {
      ctx.globalAlpha = m.type === "Cover" ? 1 : 0.4
      ctx.fillRect(x, y, bw, bh)
    }
    if (m.type === "Text") {
      ctx.font = "bold " + Math.max(1, bh * 0.8) + "px sans-serif"
      ctx.textBaseline = "middle"
      ctx.fillText(m.text, x, y + bh / 2, bw)
    }
    if (m.type === "Arrow") {
      const a = Math.atan2(bh, bw),
        tip = Math.min(Math.hypot(bw, bh) / 2, ctx.lineWidth * 5)
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + bw, y + bh)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(x + bw, y + bh)
      for (const side of [-1, 1])
        ctx.lineTo(
          x + bw - tip * Math.cos(a + side * 0.5),
          y + bh - tip * Math.sin(a + side * 0.5),
        )
      ctx.closePath()
      ctx.fill()
    }
    if (m.type === "Pixelate") {
      const small = new OffscreenCanvas(
          Math.max(1, Math.round(bw / 14)),
          Math.max(1, Math.round(bh / 14)),
        ),
        p = small.getContext("2d")!
      p.drawImage(canvas, x, y, bw, bh, 0, 0, small.width, small.height)
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(small, x, y, bw, bh)
    }
    ctx.restore()
  }
  return canvas
}
