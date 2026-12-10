import { openPhoto } from "./photo"
import { checkSize } from "./photo-geometry"
import { channels } from "./style"
import { zipSync } from "fflate"
import type { Options, Engine, Result } from "../types"
const escape = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
function surface(w: number, h: number) {
  checkSize(w, h)
  return new OffscreenCanvas(w, h)
}
async function encode(
  c: OffscreenCanvas,
  format: string,
  name: string,
): Promise<Result> {
  const ext = format.toLowerCase().replace("jpeg", "jpg"),
    mime = "image/" + (ext === "jpg" ? "jpeg" : ext)
  if (ext === "jpg") {
    const ctx = c.getContext("2d")!
    ctx.globalCompositeOperation = "destination-over"
    ctx.fillStyle = "#fff"
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.globalCompositeOperation = "source-over"
  }
  const blob = await c.convertToBlob({ type: mime, quality: 0.94 })
  return {
    value: blob,
    mime: blob.type,
    filename: name + "." + (blob.type === mime ? ext : "png"),
    metrics: { Width: c.width, Height: c.height },
  }
}
function placeholder(o: Options) {
  const w = Number(o.width),
    h = Number(o.height),
    label = String(o.label || w + " × " + h),
    lines = label.split("\n"),
    font = Math.max(
      1,
      Math.min(
        w / (Math.max(...lines.map((l) => l.length), 1) * 0.66 + 1),
        h / (lines.length + 1),
        160,
      ),
    ),
    c = surface(w, h),
    ctx = c.getContext("2d")!,
    step = Math.max(8, Math.round(Math.min(w, h) / 10))
  const edges: number[][] = []
  if (o.pattern === "Cross") edges.push([0, 0, w, h], [w, 0, 0, h])
  if (o.pattern === "Grid") {
    for (let i = step; i < w; i += step) edges.push([i, 0, i, h])
    for (let i = step; i < h; i += step) edges.push([0, i, w, i])
  }
  ctx.fillStyle = String(o.bgColor)
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = String(o.textColor)
  ctx.globalAlpha = 0.22
  for (const [x, y, xx, yy] of edges) {
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(xx, yy)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
  ctx.fillStyle = String(o.textColor)
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.font = font + "px sans-serif"
  const text = lines.map((l, i) => {
    const y = h / 2 + (i - (lines.length - 1) / 2) * font * 1.2
    ctx.fillText(l, w / 2, y)
    return `<text x="${w / 2}" y="${y}" dominant-baseline="central" text-anchor="middle" font-family="sans-serif" font-size="${font}" fill="${o.textColor}">${escape(l)}</text>`
  })
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="${o.bgColor}"/>${edges.map(([x, y, xx, yy]) => `<path d="M${x} ${y}L${xx} ${yy}" stroke="${o.textColor}" opacity=".22"/>`).join("")}${text.join("")}</svg>`
  return { c, svg }
}
function wrap(
  ctx: OffscreenCanvasRenderingContext2D,
  text: string,
  max: number,
) {
  const lines: string[] = []
  for (const p of text.split("\n")) {
    let line = ""
    for (const word of p.split(/\s+/)) {
      const next = line ? line + " " + word : word
      if (line && ctx.measureText(next).width > max) {
        lines.push(line)
        line = word
      } else line = next
    }
    lines.push(line)
  }
  return lines
}
function caption(im: ImageBitmap, o: Options) {
  const w = im.width,
    h = im.height,
    bar = o.style === "Caption bar",
    size = (w * Number(o.size)) / 100,
    step = size * 1.12,
    font = String(
      (
        {
          "Impact (meme)": "Impact, sans-serif",
          Sans: "sans-serif",
          Serif: "serif",
          Mono: "monospace",
          Handwritten: "cursive",
        } as Record<string, string>
      )[String(o.font)],
    ),
    canvas = surface(w, h),
    ctx = canvas.getContext("2d")!,
    fontStyle = (bar ? "500 " : "900 ") + size + "px " + font
  ctx.font = fontStyle
  const lines = (s: string) =>
    wrap(ctx, o.uppercase ? s.toUpperCase() : s, w * 0.94)
  const block = lines(String(o.caption)),
    barHeight = bar ? Math.ceil(step * block.length + size * 0.6) : 0
  checkSize(w, h + barHeight)
  canvas.height = h + barHeight
  ctx.fillStyle = String(o.barColor)
  if (bar) ctx.fillRect(0, 0, w, canvas.height)
  ctx.drawImage(im, 0, bar && o.position === "Above" ? barHeight : 0)
  ctx.font = fontStyle
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.lineJoin = "round"
  ctx.lineWidth = Math.max(1, size * 0.09)
  ctx.fillStyle = String(o.textColor)
  ctx.strokeStyle = String(o.outlineColor)
  function draw(rows: string[], y: number) {
    rows.forEach((l, i) => {
      if (!bar && o.outline) ctx.strokeText(l, w / 2, y + i * step, w * 0.96)
      ctx.fillText(l, w / 2, y + i * step, w * 0.96)
    })
  }
  if (bar) draw(block, (o.position === "Above" ? 0 : h) + size * 0.8)
  else {
    draw(lines(String(o.top)), size * 0.72)
    const bottom = lines(String(o.bottom))
    draw(bottom, h - size * 0.72 - (bottom.length - 1) * step)
  }
  return canvas
}
function ascii(im: ImageBitmap, o: Options): Result | Promise<Result> {
  const w = Number(o.width),
    h = Math.max(1, Math.round((im.height / im.width) * w * 0.5)),
    c = surface(w, h),
    ctx = c.getContext("2d")!
  if (h * w > 200000) throw new Error("Choose a narrower character grid.")
  ctx.fillStyle = o.dark ? "black" : "white"
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage(im, 0, 0, w, h)
  const pixels = ctx.getImageData(0, 0, w, h).data,
    ramp = (
      {
        Standard: " .:-=+*#%@",
        Detailed:
          " .'\x60^\",:;Il!i~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
        Blocks: " ░▒▓█",
        Binary: "01",
        Dots: " ⠁⠃⠇⠏⠟⠿⡿⣿",
      } as Record<string, string>
    )[String(o.ramp)]
  const out = o.format === "PNG" ? surface(w * 8, h * 16) : null,
    paint = out?.getContext("2d")
  if (paint) {
    paint.fillStyle = o.dark ? "black" : "white"
    paint.fillRect(0, 0, w * 8, h * 16)
    paint.font = "14px monospace"
    paint.textBaseline = "top"
  }
  const lines: string[] = []
  for (let y = 0; y < h; y++) {
    let line = ""
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4,
        [r, g, b] = pixels.subarray(i, i + 3),
        l = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255,
        ch = ramp[Math.round((o.dark ? l : 1 - l) * (ramp.length - 1))],
        color = o.colour ? `rgb(${r},${g},${b})` : o.dark ? "white" : "black"
      line +=
        o.format === "HTML"
          ? o.colour
            ? `<span style="color:${color}">${escape(ch)}</span>`
            : escape(ch)
          : ch
      if (paint) {
        paint.fillStyle = color
        paint.fillText(ch, x * 8, y * 16)
      }
    }
    lines.push(line)
  }
  if (out) return encode(out, "PNG", "ascii")
  const html = o.format === "HTML"
  return {
    value: html
      ? `<!doctype html><meta charset="utf-8"><pre style="background:${o.dark ? "black" : "white"};color:${o.dark ? "white" : "black"}">${lines.join("\n")}</pre>`
      : lines.join("\n"),
    mime: html ? "text/html" : "text/plain",
    filename: html ? "ascii.html" : "ascii.txt",
    metrics: { Columns: w, Rows: h },
  }
}
function watermark(im: ImageBitmap, o: Options) {
  const c = surface(im.width, im.height),
    ctx = c.getContext("2d")!,
    size = (c.width * Number(o.size)) / 100,
    pad = Math.max(3, c.width * 0.025),
    text = String(o.text)
  ctx.drawImage(im, 0, 0)
  ctx.font =
    (o.weight === "Regular" ? 400 : o.weight === "Bold" ? 700 : 900) +
    " " +
    size +
    "px sans-serif"
  ctx.fillStyle = String(o.textColor)
  ctx.globalAlpha = Number(o.opacity) / 100
  ctx.textBaseline = "middle"
  if (o.shadow) {
    ctx.shadowColor = "#0009"
    ctx.shadowBlur = size * 0.12
    ctx.shadowOffsetY = size * 0.06
  }
  const width = Math.max(
    1,
    Math.min(c.width - pad * 2, ctx.measureText(text).width),
  )
  if (o.position === "tile") {
    for (let y = pad + size / 2; y < c.height; y += Math.max(10, size * 2.5))
      for (let x = pad; x < c.width; x += width + Math.max(8, pad * 2))
        ctx.fillText(text, x, y, Math.max(1, c.width - 2 * pad))
  } else {
    const p = String(o.position),
      x = p.includes("left")
        ? pad
        : p.includes("right")
          ? c.width - pad
          : c.width / 2,
      y = p.includes("top")
        ? pad + size / 2
        : p.includes("bottom")
          ? c.height - pad - size / 2
          : c.height / 2
    ctx.textAlign = p.includes("left")
      ? "left"
      : p.includes("right")
        ? "right"
        : "center"
    ctx.fillText(text, x, y, Math.max(1, c.width - 2 * pad))
  }
  return c
}
export const runImageArt: Engine = async (input, o, id, context) => {
  for (const k of Object.keys(o))
    if (k.endsWith("Color")) channels(String(o[k]))
  if (id === "placeholder-image") {
    const { c, svg } = placeholder(o)
    return o.format === "SVG"
      ? {
          value: new Blob([svg], { type: "image/svg+xml" }),
          mime: "image/svg+xml",
          filename: "placeholder.svg",
        }
      : encode(c, String(o.format), "placeholder")
  }
  const files = Array.isArray(input) ? input : [input as Blob],
    entries: Record<string, Uint8Array> = Object.create(null)
  for (const [i, file] of files.entries()) {
    context?.signal?.throwIfAborted()
    const im = await openPhoto(file)
    try {
      if (id === "image-to-ascii") return await ascii(im, o)
      const isMark = id === "image-watermark",
        canvas = isMark ? watermark(im, o) : caption(im, o),
        format =
          o.format === "Same"
            ? { "image/jpeg": "JPG", "image/webp": "WebP" }[file.type] || "PNG"
            : String(o.format),
        name =
          ((file as File).name || "image")
            .split(/[\\/]/)
            .pop()!
            .replace(/\.[^.]+$/, "") +
          "-" +
          (isMark ? "watermark" : "caption"),
        r = await encode(canvas, format, name)
      if (files.length === 1) return r
      entries[i + 1 + "-" + r.filename] = new Uint8Array(
        await (r.value as Blob).arrayBuffer(),
      )
    } finally {
      im.close()
    }
  }
  return {
    value: new Blob([new Uint8Array(zipSync(entries, { level: 0 }))], {
      type: "application/zip",
    }),
    mime: "application/zip",
    filename: "watermarks.zip",
  }
}
