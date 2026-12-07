import type { Engine } from "../types"
import { detectImage } from "./image"
import { clamp, studioLayout } from "./studio-layout"
import { readMarks, paintMarks } from "./annotations"
import { palettes } from "./studio-specs"
export const runStudio: Engine = async (input, o) => {
  const file = input as Blob
  if (!file.size || file.size > 32 * 1024 * 1024)
    throw new Error("Choose a nonempty image up to 32 MiB.")
  if (String(o.caption).length > 240)
    throw new Error("Keep the caption within 240 characters.")
  for (const key of ["startColor", "endColor", "captionColor"])
    if (!/^#[a-f\d]{6}$/i.test(String(o[key])))
      throw new Error("Colors must use six-digit hex values.")
  detectImage(new Uint8Array(await file.slice(0, 64).arrayBuffer()))
  if (
    typeof createImageBitmap === "undefined" ||
    typeof OffscreenCanvas === "undefined"
  )
    throw new Error("This browser does not support local canvas rendering.")
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("The image could not be decoded.")
  })
  try {
    const marked = paintMarks(bitmap, readMarks(String(o.annotations)))
    const w = bitmap.width,
      h = bitmap.height,
      { width, height, W, H, unit, bar, border, fw, fh, rad, caption } =
        studioLayout(w, h, o)
    const canvas = new OffscreenCanvas(W, H),
      ctx = canvas.getContext("2d")
    if (!ctx) throw new Error("2D canvas is unavailable.")
    ctx.scale(W / width, H / height)
    const rect = (x: number, y: number, rw: number, rh: number, r: number) => {
      ctx.beginPath()
      ctx.roundRect(x, y, rw, rh, Math.min(r, rw / 2, rh / 2))
    }
    const fill = (color: string) => {
      ctx.fillStyle = color
      ctx.fillRect(0, 0, width, height)
    }
    if (o.format === "JPEG") fill("#ffffff")
    if (o.background === "Solid") fill(String(o.startColor))
    if (o.background === "Gradient") {
      const pair = palettes[String(o.palette)] ?? [
          String(o.startColor),
          String(o.endColor),
        ],
        a = ((Number(o.angle) - 90) * Math.PI) / 180,
        c = Math.cos(a),
        s = Math.sin(a),
        length = Math.abs(width * c) + Math.abs(height * s)
      const grad = ctx.createLinearGradient(
        (width - c * length) / 2,
        (height - s * length) / 2,
        (width + c * length) / 2,
        (height + s * length) / 2,
      )
      grad.addColorStop(0, pair[0])
      grad.addColorStop(1, pair[1])
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, width, height)
    } else if (o.background === "Blur") {
      const blur = clamp(Math.min(width, height) * 0.04, 4, 60),
        z = Math.max((width + blur * 6) / w, (height + blur * 6) / h)
      ctx.save()
      ctx.filter = "blur(" + blur + "px)"
      ctx.drawImage(
        marked,
        (width - w * z) / 2,
        (height - h * z) / 2,
        w * z,
        h * z,
      )
      ctx.restore()
    }
    const dark = o.theme === "Dark",
      chrome = dark ? "#252933" : "#e8eaf0",
      ink = dark ? "#626976" : "#b2b8c4"
    ctx.save()
    ctx.translate(
      width / 2,
      height / 2 + (o.position === "Top" ? caption : -caption) / 2,
    )
    ctx.rotate(rad)
    ctx.translate(-fw / 2, -fh / 2)
    if (Number(o.shadow) > 0) {
      ctx.shadowColor = "rgba(0,0,0," + Number(o.shadow) * 0.007 + ")"
      ctx.shadowBlur = (unit * 0.8 * W) / width
      ctx.shadowOffsetY = (unit * 0.3 * H) / height
    }
    rect(0, 0, fw, fh, Number(o.radius))
    ctx.fillStyle = o.frame === "None" ? "rgba(0,0,0,0)" : chrome
    ctx.fill()
    ctx.shadowColor = "transparent"
    ctx.clip()
    if (bar) {
      if (o.frame === "Windows") {
        ctx.fillStyle = ink
        for (let i = 0; i < 3; i++)
          ctx.fillRect(
            fw - bar * (0.5 + i * 0.65),
            bar * 0.45,
            bar * 0.24,
            bar * 0.1,
          )
      } else {
        ;["#ed7770", "#eac766", "#75bb88"].forEach((color, i) => {
          ctx.beginPath()
          ctx.arc(bar * (0.45 + i * 0.43), bar / 2, bar * 0.12, 0, Math.PI * 2)
          ctx.fillStyle = color
          ctx.fill()
        })
      }
      if (o.frame === "Browser") {
        ctx.fillStyle = ink
        rect(fw * 0.24, bar * 0.22, fw * 0.54, bar * 0.56, bar * 0.2)
        ctx.fill()
      }
    }
    ctx.drawImage(marked, border, border + bar, w, h)
    if (o.frame === "Laptop") {
      ctx.fillStyle = ink
      ctx.fillRect(fw * 0.33, fh - unit * 0.24, fw * 0.34, unit * 0.08)
    }
    ctx.restore()
    if (caption) {
      ctx.fillStyle = String(o.captionColor)
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.font = "600 " + Math.round(caption * 0.55) + "px sans-serif"
      ctx.fillText(
        String(o.caption),
        width / 2,
        o.position === "Top" ? caption / 2 : height - caption / 2,
        width * 0.92,
      )
    }
    const mime = "image/" + String(o.format).toLowerCase(),
      blob = await canvas.convertToBlob({ type: mime, quality: 0.92 })
    if (blob.type !== mime)
      throw new Error("This browser cannot encode the selected format.")
    return {
      value: blob,
      mime,
      filename:
        "screenshot." +
        (o.format === "JPEG" ? "jpg" : String(o.format).toLowerCase()),
      metrics: {
        Width: W,
        Height: H,
        "Source width": w,
        "Source height": h,
        "Export bytes": blob.size,
      },
    }
  } finally {
    bitmap.close()
  }
}
