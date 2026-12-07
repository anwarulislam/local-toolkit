import { zipSync, strToU8 } from "fflate"
import { checkBatchSize } from "./batch-specs"
import { detectImage } from "./image"
import {
  arrange,
  contactLayout,
  spriteLayout,
  tileLayout,
  type Placed,
} from "./compose-layout"
import type { Engine, Result } from "../types"
const filename = (f: Blob) => (f as File).name?.split(/[/\\]/).pop() || "image"
function canvas(w: number, h: number) {
  if (w * h > 48000000 || Math.max(w, h) > 16384)
    throw new Error(
      "The output exceeds 48 MP or 16,384 pixels per side. Reduce the layout size.",
    )
  return new OffscreenCanvas(w, h)
}
async function encode(c: OffscreenCanvas, format: string, q = 92) {
  const mime = "image/" + format.toLowerCase(),
    value = await c.convertToBlob({ type: mime, quality: q / 100 })
  if (value.type !== mime)
    throw new Error("This format cannot be encoded by your browser.")
  return value
}
function archive(
  entries: Record<string, Uint8Array>,
  name: string,
  metrics: Result["metrics"],
): Result {
  const size = Object.values(entries).reduce((n, b) => n + b.byteLength, 0)
  if (size > 192 * 1024 * 1024) throw new Error("The archive exceeds 192 MiB.")
  return {
    value: new Blob([new Uint8Array(zipSync(entries, { level: 0 }))], {
      type: "application/zip",
    }),
    filename: name,
    mime: "application/zip",
    metrics,
  }
}
function stamp() {
  const d = new Date(),
    p = (v: number) => String(v).padStart(2, "0")
  return (
    d.getFullYear() +
    p(d.getMonth() + 1) +
    p(d.getDate()) +
    "-" +
    p(d.getHours()) +
    p(d.getMinutes()) +
    p(d.getSeconds())
  )
}
const cssId = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "") || "image"
function spriteMeta(
  files: Blob[],
  rects: Placed[],
  w: number,
  h: number,
  prefix: string,
) {
  const raw = cssId(prefix),
    base = /^[a-z_]/.test(raw) ? raw : "s-" + raw,
    seen = new Set<string>(),
    keys = files.map((f) => {
      const s = cssId(filename(f).replace(/\.[^.]+$/, ""))
      let key = s
      for (let i = 2; seen.has(key); i++) key = s + "-" + i
      seen.add(key)
      return key
    })
  const frames = Object.fromEntries(
      keys.map((key, i) => [key, { frame: rects[i] }]),
    ),
    css =
      "." +
      base +
      ' {\n  background-image: url("sprites.png");\n  background-repeat: no-repeat;\n  display: inline-block;\n}\n' +
      rects
        .map(
          (r, i) =>
            "\n." +
            base +
            "-" +
            keys[i] +
            " {\n  width: " +
            r.w +
            "px;\n  height: " +
            r.h +
            "px;\n  background-position: -" +
            r.x +
            "px -" +
            r.y +
            "px;\n}\n",
        )
        .join("")
  return {
    CSS: css,
    JSON: JSON.stringify(
      { meta: { image: "sprites.png", size: { w, h } }, frames },
      null,
      2,
    ),
  }
}
export const runCompose: Engine = async (input, o, id, context = {}) => {
  const files = Array.isArray(input) ? input : [input as Blob],
    sprites = id === "sprite-sheet-generator",
    contact = id === "contact-sheet",
    split = id === "image-split",
    preview = o.action === "Preview",
    format = sprites ? "PNG" : String(o.format),
    ext = format === "JPEG" ? "jpg" : format.toLowerCase(),
    images: ImageBitmap[] = []
  checkBatchSize(files)
  let pixels = 0
  try {
    for (const f of files) {
      context.signal?.throwIfAborted()
      if (f.size > 32 * 1024 * 1024)
        throw new Error("Each image must be below 32 MiB.")
      detectImage(new Uint8Array(await f.slice(0, 64).arrayBuffer()))
      const im = await createImageBitmap(f)
      images.push(im)
      pixels += im.width * im.height
      if (pixels > 64000000)
        throw new Error("Combined source images exceed 64 MP.")
    }
    const sizes = images.map((im) => ({ w: im.width, h: im.height }))
    if (split) {
      const { w, h } = sizes[0],
        tiles = tileLayout(w, h, Number(o.cols), Number(o.rows)),
        metrics = { Width: w, Height: h, Tiles: tiles.length },
        stem = filename(files[0]).replace(/\.[^.]+$/, "")
      if (preview) {
        const c = canvas(w, h)
        c.getContext("2d")!.drawImage(images[0], 0, 0)
        return {
          value: await encode(c, "PNG"),
          mime: "image/png",
          filename: "preview.png",
          metrics,
        }
      }
      const entries: Record<string, Uint8Array> = Object.create(null)
      for (const [i, t] of tiles.entries()) {
        context.signal?.throwIfAborted()
        const c = canvas(t.w, t.h),
          g = c.getContext("2d")!
        if (format === "JPEG") {
          g.fillStyle = "white"
          g.fillRect(0, 0, t.w, t.h)
        }
        g.drawImage(images[0], t.x, t.y, t.w, t.h, 0, 0, t.w, t.h)
        const blob = await encode(c, format, Number(o.quality))
        entries[
          stem +
            "-" +
            String(i + 1).padStart(2, "0") +
            "-r" +
            t.row +
            "c" +
            t.col +
            "." +
            ext
        ] = new Uint8Array(await blob.arrayBuffer())
      }
      return archive(entries, stem + "-tiles.zip", metrics)
    }
    const g = contact
        ? contactLayout(files.length, o)
        : sprites
          ? spriteLayout(sizes, o)
          : arrange(sizes, o),
      c = canvas(g.w, g.h),
      ctx = c.getContext("2d")!
    if (!sprites && (!o.transparent || format === "JPEG")) {
      if (!/^#[a-f\d]{6}$/i.test(String(o.bg)))
        throw new Error("Enter a six-digit background color.")
      ctx.fillStyle = o.transparent ? "#ffffff" : String(o.bg)
      ctx.fillRect(0, 0, g.w, g.h)
    }
    if (contact && o.title) {
      ctx.fillStyle = "#161616"
      ctx.textBaseline = "middle"
      ctx.font = "bold " + Math.round(Number(o.cell) * 0.15) + "px sans-serif"
      ctx.fillText(
        String(o.title),
        Number(o.gap),
        Number(o.gap) + Number(o.cell) * 0.15,
        g.w - 2 * Number(o.gap),
      )
    }
    for (const [i, r] of g.rects.entries()) {
      const im = images[i]
      if (contact) {
        const z = Math.min(r.w / im.width, r.h / im.height),
          w = im.width * z,
          h = im.height * z
        ctx.drawImage(im, r.x + (r.w - w) / 2, r.y + (r.h - h) / 2, w, h)
        if (o.labels) {
          ctx.fillStyle = "#171717"
          ctx.font =
            "500 " + Math.max(10, Math.round(r.w * 0.075)) + "px sans-serif"
          ctx.textAlign = "center"
          ctx.textBaseline = "top"
          ctx.fillText(filename(files[i]), r.x + r.w / 2, r.y + r.h + 5, r.w)
        }
      } else ctx.drawImage(im, r.x, r.y, r.w, r.h)
    }
    const blob = await encode(c, format),
      metrics = {
        Width: g.w,
        Height: g.h,
        ...(sprites
          ? spriteMeta(files, g.rects, g.w, g.h, String(o.prefix))
          : {}),
      }
    if (sprites && !preview)
      return archive(
        {
          "sprites.png": new Uint8Array(await blob.arrayBuffer()),
          "sprites.css": strToU8(metrics.CSS!),
          "sprites.json": strToU8(metrics.JSON!),
        },
        "sprite-sheet.zip",
        metrics,
      )
    return {
      value: blob,
      mime: blob.type,
      filename: sprites
        ? "sprites.png"
        : (contact ? "contact-sheet-" : "combined-") + stamp() + "." + ext,
      metrics,
    }
  } finally {
    images.forEach((im) => im.close())
  }
}
