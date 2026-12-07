import type { Engine, Options } from "../types"
import { artSizes } from "./social-art-specs"
import { paintBackground } from "./social-art-pattern"
function paintWords(
  c: OffscreenCanvasRenderingContext2D,
  w: number,
  h: number,
  o: Options,
) {
  const head = String(o.headline),
    sub = String(o.subtitle)
  if (!head && !sub) return
  if (head.length + sub.length > 12000)
    throw new Error("Keep the combined text under 12,000 characters.")
  const u = Math.min(w, h),
    size = Math.max(10, (u * 0.071 * Number(o.textSize)) / 100),
    ss = size * 0.38,
    pad = u * 0.032,
    margin = u * 0.047,
    max = w - 2 * (margin + pad),
    center = o.align === "Center"
  const lines: { s: string; size: number; bold: number }[] = []
  const add = (s: string, fs: number, bold: number) => {
    if (!s) return
    c.font = bold + " " + fs + "px Arial, sans-serif"
    for (const paragraph of s.split("\n")) {
      let line = ""
      for (const word of paragraph.split(/\s+/)) {
        const joined = line ? line + " " + word : word
        if (line && c.measureText(joined).width > max) {
          lines.push({ s: line, size: fs, bold })
          line = word
        } else line = joined
      }
      lines.push({ s: line, size: fs, bold })
    }
  }
  add(head, size, 900)
  add(sub, ss, 650)
  let tw = 0,
    th = 0
  for (const l of lines) {
    c.font = l.bold + " " + l.size + "px Arial, sans-serif"
    tw = Math.max(tw, Math.min(max, c.measureText(l.s).width))
    th += l.size * 1.18
  }
  if (head && sub) th += ss * 0.35
  const bw = tw + pad * 2,
    bh = th + pad * 2,
    x = center ? (w - bw) / 2 : margin,
    y = (h - bh) / 2
  if (o.box !== "None") {
    if (o.box === "Card") {
      c.fillStyle = "#111111"
      c.fillRect(x + u * 0.009, y + u * 0.009, bw, bh)
    }
    c.fillStyle = o.box === "Dark" ? "rgba(0,0,0,0.76)" : "#fffdf8"
    c.fillRect(x, y, bw, bh)
    if (o.box === "Card") {
      c.strokeStyle = "#111111"
      c.lineWidth = Math.max(1, u * 0.0045)
      c.strokeRect(x, y, bw, bh)
    }
  }
  c.fillStyle =
    o.box === "Dark" && String(o.ink).toLowerCase() === "#111111"
      ? "#ffffff"
      : String(o.ink)
  c.textAlign = center ? "center" : "left"
  c.textBaseline = "top"
  let py = y + pad
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]
    if (i && l.size !== lines[i - 1].size) py += ss * 0.35
    c.font = l.bold + " " + l.size + "px Arial, sans-serif"
    c.fillText(l.s, center ? w / 2 : x + pad, py, max)
    py += l.size * 1.18
  }
}
export const runSocialArt: Engine = async (input, o) => {
  const [label, w, h] = artSizes[String(o.preset)],
    colors = [1, 2, 3, 4].map((n) => String(o["color" + n]))
  if ([...colors, String(o.ink)].some((s) => !/^#[\da-f]{6}$/i.test(s)))
    throw new Error("Enter six-digit hex colors.")
  if (o.round && o.format === "JPG")
    throw new Error("Choose PNG for a transparent circle crop.")
  const cv = new OffscreenCanvas(w, h),
    c = cv.getContext("2d")
  if (!c) throw new Error("Canvas rendering is unavailable.")
  paintBackground(c, w, h, String(o.background), colors)
  if (input instanceof Blob) {
    if (!input.size || input.size > 32 * 1024 * 1024)
      throw new Error("Choose an image up to 32 MiB.")
    const image = await createImageBitmap(input).catch(() => {
      throw new Error("Unable to read the photo.")
    })
    try {
      const fn = o.fit === "Fill" ? Math.max : Math.min,
        scale = (fn(w / image.width, h / image.height) * Number(o.zoom)) / 100,
        dw = image.width * scale,
        dh = image.height * scale
      c.drawImage(
        image,
        ((w - dw) * Number(o.horizontal)) / 100,
        ((h - dh) * Number(o.vertical)) / 100,
        dw,
        dh,
      )
      c.fillStyle = "rgba(0,0,0," + Number(o.darken) / 100 + ")"
      c.fillRect(0, 0, w, h)
    } finally {
      image.close()
    }
  }
  paintWords(c, w, h, o)
  if (o.round) {
    c.globalCompositeOperation = "destination-in"
    c.fillStyle = "black"
    c.beginPath()
    c.arc(w / 2, h / 2, Math.min(w, h) / 2, 0, Math.PI * 2)
    c.fill()
    c.globalCompositeOperation = "source-over"
  }
  const jpeg = o.format === "JPG"
  const mime = jpeg ? "image/jpeg" : "image/png",
    blob = await cv.convertToBlob({ type: mime, quality: 0.92 })
  return {
    value: blob,
    mime,
    filename: o.preset + "-" + w + "x" + h + (jpeg ? ".jpg" : ".png"),
    metrics: { platform: label, width: w, height: h },
  }
}
