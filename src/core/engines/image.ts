import { presets } from "./image-specs"
import type { Engine, Options, Result } from "../types"
export function detectImage(bytes: Uint8Array) {
  const s = String.fromCharCode(...bytes.subarray(0, 64))
  if (s.startsWith("\x89PNG\r\n\x1a\n")) return "png"
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "jpeg"
  if (s.startsWith("RIFF") && s.slice(8, 12) === "WEBP") return "webp"
  if (s.startsWith("GIF87a") || s.startsWith("GIF89a")) return "gif"
  if (s.startsWith("BM")) return "bmp"
  if (s.slice(4, 8) === "ftyp" && /avif|avis/.test(s.slice(8))) return "avif"
  throw new Error("Choose a supported PNG, JPEG, WebP, AVIF, GIF or BMP image.")
}
export function dimensions(w: number, h: number, opts: Options) {
  let scale = 1
  if (opts.mode === "Percentage") scale = Number(opts.percent) / 100
  else if (opts.mode === "Fit inside")
    scale = Math.min(Number(opts.width) / w, Number(opts.height) / h)
  else if (opts.limit && opts.limit !== "Original")
    scale = Math.min(1, Number(opts.limit) / Math.max(w, h))
  const width = Math.max(
      1,
      Math.round(opts.mode === "Pixels" ? Number(opts.width) : w * scale),
    ),
    height = Math.max(
      1,
      Math.round(opts.mode === "Pixels" ? Number(opts.height) : h * scale),
    )
  if (width * height > 48_000_000 || Math.max(width, height) > 16384)
    throw new Error("Output exceeds the 48 MP or 16,384 px per-side limit.")
  return { width, height }
}
export const runImage: Engine = async (input, opts, id): Promise<Result> => {
  const file = input as Blob
  if (!file.size || file.size > 32 * 1024 * 1024)
    throw new Error("Choose a nonempty image up to 32 MiB.")
  const source = detectImage(
    new Uint8Array(await file.slice(0, 64).arrayBuffer()),
  )
  const preset = Object.hasOwn(presets, id) ? presets[id] : undefined
  if (preset && source !== preset[0])
    throw new Error(
      "This preset needs a " + preset[0].toUpperCase() + " image.",
    )
  if (
    typeof createImageBitmap === "undefined" ||
    typeof OffscreenCanvas === "undefined"
  )
    throw new Error(
      "Image processing needs browser bitmap decoding and OffscreenCanvas support.",
    )
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("This browser cannot decode this image.")
  })
  try {
    if (id === "image-dimensions") {
      const divisor = (a: number, b: number): number =>
        b ? divisor(b, a % b) : a
      const g = divisor(bitmap.width, bitmap.height)
      return {
        value: `${bitmap.width} × ${bitmap.height} px`,
        metrics: {
          Width: bitmap.width,
          Height: bitmap.height,
          Ratio: `${bitmap.width / g}:${bitmap.height / g}`,
          Megapixels: ((bitmap.width * bitmap.height) / 1e6).toFixed(3),
        },
        mime: "text/plain",
        filename: "dimensions.txt",
      }
    }
    const { width, height } = dimensions(bitmap.width, bitmap.height, opts),
      angle = Number(opts.angle ?? 0),
      swapped = angle % 180 !== 0
    const canvas = new OffscreenCanvas(
      swapped ? height : width,
      swapped ? width : height,
    )
    const ctx = canvas.getContext("2d")
    if (!ctx) throw new Error("2D rendering is unavailable.")
    const to =
      preset?.[1] ??
      (opts.format === "Same"
        ? source
        : String(opts.format ?? "webp").toLowerCase())
    if (!["webp", "png", "avif", "jpeg"].includes(to))
      throw new Error("Choose a supported output format instead of Same.")
    if (to === "jpeg") {
      ctx.fillStyle = String(opts.backgroundColor ?? "#ffffff")
      ctx.fillRect(0, 0, canvas.width, canvas.height)
    }
    ctx.translate(canvas.width / 2, canvas.height / 2)
    ctx.rotate((angle * Math.PI) / 180)
    ctx.scale(
      opts.flip === "Horizontal" ? -1 : 1,
      opts.flip === "Vertical" ? -1 : 1,
    )
    ctx.imageSmoothingQuality = "high"
    ctx.drawImage(bitmap, -width / 2, -height / 2, width, height)
    const mime = "image/" + to,
      blob = await canvas.convertToBlob({
        type: mime,
        quality: Number(opts.quality ?? 75) / 100,
      })
    if (blob.type !== mime)
      throw new Error(
        "This browser cannot encode " +
          to.toUpperCase() +
          ". Try PNG, JPEG or WebP.",
      )
    return {
      value: blob,
      mime,
      filename: "result." + (to === "jpeg" ? "jpg" : to),
      metrics: {
        Dimensions: `${canvas.width} × ${canvas.height} px`,
        "Input bytes": file.size,
        "Output bytes": blob.size,
        "Size change": ((blob.size / file.size - 1) * 100).toFixed(1) + "%",
      },
    }
  } finally {
    bitmap.close()
  }
}
