import { strToU8, zipSync } from "fflate"
import { snippet, iconManifest, selectedIcons } from "./icon-kit-specs"
import type { Engine, Options, Result } from "../types"
export function icoBytes(images: { size: number; bytes: Uint8Array }[]) {
  const start = 6 + 16 * images.length,
    out = new Uint8Array(
      start + images.reduce((s, v) => s + v.bytes.length, 0),
    ),
    d = new DataView(out.buffer)
  d.setUint16(2, 1, true)
  d.setUint16(4, images.length, true)
  let pos = start
  images.forEach(({ size, bytes }, i) => {
    const p = 6 + 16 * i
    out[p] = out[p + 1] = size % 256
    d.setUint16(p + 4, 1, true)
    d.setUint16(p + 6, 32, true)
    d.setUint32(p + 8, bytes.length, true)
    d.setUint32(p + 12, pos, true)
    out.set(bytes, pos)
    pos += bytes.length
  })
  return out
}
export async function decodeIcon(file: Blob) {
  try {
    return await createImageBitmap(file)
  } catch {
    if (typeof document === "undefined")
      throw Error("This image needs a browser window to decode.")
    const url = URL.createObjectURL(file)
    try {
      const img = new Image()
      img.src = url
      await img.decode()
      // SVGs with only a viewBox need an explicit raster size in Chrome.
      const ratio = img.naturalWidth / img.naturalHeight
      if (!Number.isFinite(ratio) || ratio <= 0)
        throw Error("Invalid image dimensions.")
      const canvas = new OffscreenCanvas(
        Math.max(1, Math.round(1024 * Math.min(1, ratio))),
        Math.max(1, Math.round(1024 * Math.min(1, 1 / ratio))),
      )
      canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height)
      return canvas.transferToImageBitmap()
    } finally {
      URL.revokeObjectURL(url)
    }
  }
}
export function validateIcon(o: Options) {
  const text = o.source === "Letter / emoji"
  if (text && !String(o.text).trim()) throw Error("Enter a letter or emoji.")
  for (const key of text
    ? ["color", "bg"]
    : "sizes" in o && !o.fill
      ? []
      : ["bg"])
    if (!/^#[a-f0-9]{6}$/i.test(String(o[key])))
      throw Error("Use a six-digit hex colour, such as #195740.")
  if ("name" in o && !String(o.name).trim()) throw Error("Enter a site name.")
  if ("sizes" in o) selectedIcons(String(o.sizes))
}
export function paintIcon(
  o: Options,
  size: number,
  im: ImageBitmap | null,
  mode: "normal" | "mask" | "ios" = "normal",
) {
  const c = new OffscreenCanvas(size, size),
    x = c.getContext("2d")!,
    text = o.source === "Letter / emoji",
    bg = String(o.bg)
  x.imageSmoothingQuality = "high"
  if (mode !== "normal") {
    x.fillStyle = bg
    x.fillRect(0, 0, size, size)
  }
  x.save()
  x.beginPath()
  if (o.shape === "Circle" && mode === "normal")
    x.arc(size / 2, size / 2, size / 2, 0, 2 * Math.PI)
  else if (o.shape === "Rounded" && mode === "normal")
    x.roundRect(0, 0, size, size, size * 0.22)
  else x.rect(0, 0, size, size)
  x.clip()
  if (text || o.fill) {
    x.fillStyle = bg
    x.fillRect(0, 0, size, size)
  }
  const pad = Math.max(
      mode === "mask" ? (1 - Math.SQRT1_2 * 0.8) / 2 : 0,
      Number(o.padding) / 100,
    ),
    space = size * (1 - 2 * pad)
  if (text) {
    x.fillStyle = String(o.color)
    x.textAlign = "center"
    x.textBaseline = "middle"
    x.font =
      o.weight + " " + Math.max(1, space * 0.78) + "px system-ui, sans-serif"
    x.fillText(String(o.text), size / 2, size / 2, space)
  } else if (im) {
    const scale = space / Math.max(im.width, im.height),
      w = im.width * scale,
      h = im.height * scale
    x.drawImage(im, (size - w) / 2, (size - h) / 2, w, h)
  }
  x.restore()
  return c
}
export const runIconKit: Engine = async (
  input,
  o,
  id,
  ctx,
): Promise<Result> => {
  validateIcon(o)
  if (o.source === "Image" && !(input instanceof Blob))
    throw Error("Open an image or switch to Letter / emoji.")
  const im =
      input instanceof Blob && o.source === "Image"
        ? await decodeIcon(input)
        : null,
    cache = new Map<string, Uint8Array>(),
    png = async (n: number, mode: "normal" | "mask" | "ios" = "normal") => {
      ctx?.signal?.throwIfAborted()
      const key = n + mode
      if (!cache.has(key))
        cache.set(
          key,
          new Uint8Array(
            await (
              await paintIcon(o, n, im, mode).convertToBlob({
                type: "image/png",
              })
            ).arrayBuffer(),
          ),
        )
      return cache.get(key)!
    },
    ico = async (sizes: number[]) =>
      icoBytes(
        await Promise.all(
          sizes.map(async (size) => ({ size, bytes: await png(size) })),
        ),
      )
  try {
    if (id === "image-to-ico") {
      const sizes = selectedIcons(String(o.sizes))
      return {
        value: new Blob([await ico(sizes)], { type: "image/x-icon" }),
        mime: "image/x-icon",
        filename: "favicon.ico",
        metrics: { sizes: sizes.length },
      }
    }
    const entries: Record<string, Uint8Array> = {}
    if (id === "app-icon-generator") {
      for (const n of [
        1024, 180, 167, 152, 120, 87, 80, 76, 60, 58, 40, 29, 20,
      ])
        entries["ios/AppIcon-" + n + ".png"] = await png(n, "ios")
      for (const [d, n] of Object.entries({
        mdpi: 48,
        hdpi: 72,
        xhdpi: 96,
        xxhdpi: 144,
        xxxhdpi: 192,
      }))
        entries["android/mipmap-" + d + "/ic_launcher.png"] = await png(n)
      entries["android/play-store-512.png"] = await png(512)
    } else {
      entries["favicon.ico"] = await ico([16, 32, 48])
      for (const n of [16, 32, 48])
        entries["favicon-" + n + "x" + n + ".png"] = await png(n)
      entries["apple-touch-icon.png"] = await png(180, "ios")
      for (const n of [192, 512])
        entries["android-chrome-" + n + "x" + n + ".png"] = await png(n)
      entries["maskable-512x512.png"] = await png(512, "mask")
      entries["site.webmanifest"] = strToU8(
        iconManifest(String(o.name), String(o.bg)),
      )
      entries["favicon-snippet.html"] = strToU8(snippet)
    }
    const base =
      o.source === "Image" && input instanceof Blob
        ? ((input as File).name || "app")
            .split(/[/\\]/)
            .pop()!
            .replace(/\.[^.]*$/, "")
        : "app"
    return {
      value: new Blob([new Uint8Array(zipSync(entries, { level: 0 }))], {
        type: "application/zip",
      }),
      mime: "application/zip",
      filename:
        id === "app-icon-generator" ? base + "-app-icons.zip" : "favicons.zip",
      metrics: { files: Object.keys(entries).length },
    }
  } finally {
    im?.close()
  }
}
