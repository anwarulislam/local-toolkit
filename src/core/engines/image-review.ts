import { openPhoto } from "./photo"
import { checkSize } from "./photo-geometry"
import type { Engine } from "../types"
export type Area = {
  x: number
  y: number
  w: number
  h: number
  mode: string
  strength: number
}
export function parseAreas(raw: string): Area[] {
  const list: unknown = JSON.parse(raw)
  if (
    !Array.isArray(list) ||
    list.length > 1000 ||
    list.some(
      (r) =>
        !r ||
        ![r.x, r.y, r.w, r.h].every(
          (n) => Number.isFinite(n) && n >= 0 && n <= 1,
        ) ||
        r.w <= 0 ||
        r.h <= 0 ||
        r.x + r.w > 1.000001 ||
        r.y + r.h > 1.000001 ||
        !["Black box", "Pixelate", "Blur"].includes(r.mode) ||
        !Number.isFinite(r.strength) ||
        r.strength < 1 ||
        r.strength > 100,
    )
  )
    throw new Error("Invalid image selection.")
  return list
}
export function difference(a: ImageData, b: ImageData) {
  if (a.width !== b.width || a.height !== b.height)
    throw new Error("Pixel grids must be the same size.")
  let changed = 0
  for (let i = 0; i < a.data.length; i += 4) {
    let delta = Math.abs(a.data[i + 3] - b.data[i + 3])
    for (let j = 0; j < 3; j++) {
      const d = Math.abs(a.data[i + j] - b.data[i + j])
      a.data[i + j] = d
      delta += d
    }
    if (delta) changed++
    a.data[i + 3] = 255
  }
  return (100 * changed) / (a.width * a.height)
}
export const runImageReview: Engine = async (input, o, id) => {
  const files = Array.isArray(input) ? input : [input as Blob]
  if (id === "image-compare" && files.length !== 2)
    throw new Error("Choose exactly two images.")
  const file = files[id === "image-viewer" ? Number(o.image) - 1 : 0]
  if (!file) throw new Error("Choose a valid image index.")
  const im = await openPhoto(file)
  try {
    if (id === "image-viewer")
      return {
        value: file,
        mime: file.type || "application/octet-stream",
        filename: (file as File).name || "image",
        metrics: { Width: im.width, Height: im.height, Bytes: file.size },
      }
    const canvas = new OffscreenCanvas(im.width, im.height),
      ctx = canvas.getContext("2d")!
    ctx.drawImage(im, 0, 0)
    const metrics: Record<string, string | number> = {}
    if (id === "image-compare") {
      const other = await openPhoto(files[1])
      try {
        const w = Math.max(im.width, other.width),
          h = Math.max(im.height, other.height)
        checkSize(w, h)
        canvas.width = w
        canvas.height = h
        ctx.drawImage(im, 0, 0)
        const a = ctx.getImageData(0, 0, w, h)
        ctx.clearRect(0, 0, w, h)
        ctx.drawImage(other, 0, 0)
        const b = ctx.getImageData(0, 0, w, h)
        metrics["Changed pixels"] = difference(a, b).toFixed(2) + "%"
        ctx.putImageData(a, 0, 0)
      } finally {
        other.close()
      }
    } else {
      const areas = parseAreas(String(o.areas))
      metrics.Areas = areas.length
      for (const r of areas) {
        const x = Math.floor(r.x * canvas.width),
          y = Math.floor(r.y * canvas.height),
          w = Math.ceil((r.x + r.w) * canvas.width) - x,
          h = Math.ceil((r.y + r.h) * canvas.height) - y
        ctx.save()
        ctx.beginPath()
        ctx.rect(x, y, w, h)
        ctx.clip()
        if (r.mode === "Black box") {
          ctx.fillStyle = "#000"
          ctx.fillRect(x, y, w, h)
        } else if (r.mode === "Pixelate") {
          const mini = new OffscreenCanvas(
            Math.max(1, Math.ceil(w / r.strength)),
            Math.max(1, Math.ceil(h / r.strength)),
          )
          mini
            .getContext("2d")!
            .drawImage(canvas, x, y, w, h, 0, 0, mini.width, mini.height)
          ctx.imageSmoothingEnabled = false
          ctx.drawImage(mini, x, y, w, h)
        } else {
          ctx.filter = "blur(" + r.strength + "px)"
          ctx.drawImage(canvas, 0, 0)
        }
        ctx.restore()
      }
    }
    return {
      value: await canvas.convertToBlob(),
      mime: "image/png",
      filename: id + ".png",
      metrics,
    }
  } finally {
    im.close()
  }
}
