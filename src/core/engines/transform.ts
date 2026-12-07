import { zipSync } from "fflate"
import { checkBatchSize, batchLimit } from "./batch-specs"
import { detectImage } from "./image"
import type { Engine, Options, Result } from "../types"
export function transformBox(sw: number, sh: number, o: Options) {
  const rotated = Number(o.angle) % 180 !== 0,
    rw = rotated ? sh : sw,
    rh = rotated ? sw : sh,
    ratio =
      o.crop === "Original"
        ? rw / rh
        : o.crop === "Circle"
          ? 1
          : String(o.crop)
              .split(":")
              .map(Number)
              .reduce((a, b) => a / b),
    cw = Math.max(1, Math.min(rw, Math.round(rh * ratio))),
    ch = Math.max(1, Math.min(rh, Math.round(rw / ratio))),
    x = Math.round(
      (rw - cw) * (o.anchor === "Left" ? 0 : o.anchor === "Right" ? 1 : 0.5),
    ),
    y = Math.round(
      (rh - ch) * (o.anchor === "Top" ? 0 : o.anchor === "Bottom" ? 1 : 0.5),
    ),
    unit = Math.min(cw, ch) / 100,
    border = Math.round(Number(o.border) * unit),
    padding = Math.round(Number(o.padding) * unit),
    shadow = Math.round(Number(o.shadow) * unit),
    inset = border + padding + 2 * shadow,
    W = cw + inset * 2,
    H = ch + inset * 2
  if (W * H > 48000000 || Math.max(W, H) > 16384 || rw * rh > 48000000)
    throw new Error("The image exceeds the 48 MP canvas limit.")
  return {
    rw,
    rh,
    cw,
    ch,
    x,
    y,
    border,
    padding,
    shadow,
    inset,
    W,
    H,
    radius:
      o.crop === "Circle"
        ? Math.min(cw, ch) / 2
        : Math.round(Number(o.radius) * unit),
  }
}
export async function transformOne(file: Blob, o: Options): Promise<Result> {
  if (!file.size || file.size > 32 * 1024 * 1024)
    throw new Error("Choose a nonempty image up to 32 MiB.")
  for (const v of [o.backgroundColor, o.borderColor])
    if (!/^#[\da-f]{6}$/i.test(String(v)))
      throw new Error("Enter a six-digit hex color.")
  detectImage(new Uint8Array(await file.slice(0, 64).arrayBuffer()))
  const im = await createImageBitmap(file)
  try {
    const g = transformBox(im.width, im.height, o),
      turned = new OffscreenCanvas(g.rw, g.rh),
      tc = turned.getContext("2d")!,
      can = new OffscreenCanvas(g.W, g.H),
      c = can.getContext("2d")!
    tc.translate(g.rw / 2, g.rh / 2)
    tc.scale(o.flipX ? -1 : 1, o.flipY ? -1 : 1)
    tc.rotate((Number(o.angle) * Math.PI) / 180)
    tc.drawImage(im, -im.width / 2, -im.height / 2)
    if (!o.transparent || o.format === "JPG") {
      c.fillStyle = o.transparent ? "#ffffff" : String(o.backgroundColor)
      c.fillRect(0, 0, g.W, g.H)
    }
    const shape = (p: number, w: number, h: number, r: number) => {
      c.beginPath()
      if (o.crop === "Circle")
        c.ellipse(p + w / 2, p + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2)
      else c.roundRect(p, p, w, h, Math.max(0, Math.min(r, w / 2, h / 2)))
    }
    if (g.shadow || g.border) {
      c.save()
      if (g.shadow) {
        c.shadowBlur = g.shadow * 1.5
        c.shadowOffsetY = g.shadow * 0.5
        c.shadowColor = "#000000"
      }
      c.fillStyle = String(o.borderColor)
      shape(
        g.inset - g.border,
        g.cw + g.border * 2,
        g.ch + g.border * 2,
        g.radius + g.border,
      )
      c.fill()
      c.restore()
    }
    c.save()
    shape(g.inset, g.cw, g.ch, g.radius)
    c.clip()
    c.drawImage(turned, g.x, g.y, g.cw, g.ch, g.inset, g.inset, g.cw, g.ch)
    c.restore()
    const ext = String(o.format).toLowerCase(),
      mime = ext === "jpg" ? "image/jpeg" : "image/" + ext,
      value = await can.convertToBlob({
        type: mime,
        quality: Number(o.quality) / 100,
      })
    if (value.type !== mime)
      throw new Error("This browser cannot encode the selected format.")
    return {
      value,
      mime,
      filename:
        (
          ((file as File).name || "image").split(/[/\\]/).pop() || "image"
        ).replace(/\.[^.]+$/, "") +
        "-edited." +
        ext,
      metrics: {
        Width: g.W,
        Height: g.H,
        "Source width": im.width,
        "Source height": im.height,
      },
    }
  } finally {
    im.close()
  }
}
export const runTransform: Engine = async (input, o, _id, context = {}) => {
  const files = input as Blob[]
  checkBatchSize(files)
  if (files.length === 1) return transformOne(files[0], o)
  const entries: Record<string, Uint8Array> = Object.create(null)
  let bytes = 0
  for (const [i, f] of files.entries()) {
    context.signal?.throwIfAborted()
    const r = await transformOne(f, o),
      blob = r.value as Blob
    bytes += blob.size
    if (bytes > batchLimit * 2)
      throw new Error("Combined exports exceed 192 MiB.")
    let name = r.filename
    const dot = name.lastIndexOf(".")
    for (let j = 2; Object.hasOwn(entries, name); j++)
      name = r.filename.slice(0, dot) + " (" + j + ")" + r.filename.slice(dot)
    entries[name] = new Uint8Array(await blob.arrayBuffer())
    context.onItem?.({
      index: i,
      name: (f as File).name || "image",
      output: name,
      bytes: blob.size,
    })
  }
  return {
    value: new Blob([new Uint8Array(zipSync(entries, { level: 0 }))], {
      type: "application/zip",
    }),
    mime: "application/zip",
    filename: "images-" + files.length + ".zip",
    metrics: { Images: files.length },
  }
}
