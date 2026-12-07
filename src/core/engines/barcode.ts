import JsBarcode from "jsbarcode"
import { bars } from "./barcode-specs"
import type { Engine } from "../types"
const esc = (s: string) =>
  s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!)
export const runBarcode: Engine = async (input, o) => {
  const mode = String(o.symbology),
    fmt = bars[mode][0],
    val = String(input)
  if (!val || val.length > 180)
    throw new Error("Enter between 1 and 180 characters.")
  const fg = String(o.fg),
    bg = String(o.bg)
  if (![fg, bg].every((v) => /^#[a-f\d]{6}$/i.test(v)))
    throw new Error("Use six-digit hex colors.")
  const encoded: {
    encodings?: {
      data: string
      text?: string
      options: { height: number; textAlign: string }
    }[]
  } = {}
  try {
    JsBarcode(encoded, val, {
      format: fmt,
      width: Number(o.width),
      height: Number(o.height),
      displayValue: !!o.text,
      margin: 10,
    })
  } catch {
    throw new Error("Invalid value for " + mode + ". " + bars[mode][2])
  }
  const parts = encoded.encodings!
  const w = Number(o.width),
    padding = 10,
    width = parts.reduce((n, p) => n + p.data.length * w, 2 * padding),
    height = 2 * padding + Number(o.height) + (o.text ? 24 : 0),
    shown = parts.map((p) => p.text ?? "").join(""),
    base = "barcode-" + (fmt === "UPC" ? "upca" : fmt.toLowerCase())
  let left = padding
  const rects: { x: number; width: number; height: number }[] = [],
    labels: { x: number; align: CanvasTextAlign; value: string }[] = []
  for (const p of parts) {
    for (const m of p.data.matchAll(/1+/g))
      rects.push({
        x: left + m.index * w,
        width: m[0].length * w,
        height: p.options.height,
      })
    const pw = p.data.length * w,
      align = p.options.textAlign as CanvasTextAlign
    if (o.text && p.text)
      labels.push({
        value: p.text,
        x: left + (align === "left" ? 0 : align === "right" ? pw : pw / 2),
        align,
      })
    left += pw
  }
  const baseline = padding + Number(o.height) + 21,
    metrics = { value: shown || val, width, height }
  if (o.format === "SVG") {
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      width +
      '" height="' +
      height +
      '" viewBox="0 0 ' +
      width +
      " " +
      height +
      '"><rect width="100%" height="100%" fill="' +
      bg +
      '"/><g fill="' +
      fg +
      '">' +
      rects
        .map(
          (r) =>
            '<rect x="' +
            r.x +
            '" y="' +
            padding +
            '" width="' +
            r.width +
            '" height="' +
            r.height +
            '"/>',
        )
        .join("") +
      labels
        .map(
          (l) =>
            '<text x="' +
            l.x +
            '" y="' +
            baseline +
            '" font-size="20" font-family="monospace" text-anchor="' +
            (l.align === "left"
              ? "start"
              : l.align === "right"
                ? "end"
                : "middle") +
            '">' +
            esc(l.value) +
            "</text>",
        )
        .join("") +
      "</g></svg>"
    return {
      value: svg,
      mime: "image/svg+xml",
      filename: base + ".svg",
      metrics,
    }
  }
  const c = new OffscreenCanvas(width, height),
    ctx = c.getContext("2d")
  if (!ctx) throw new Error("Canvas is unavailable.")
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = fg
  rects.forEach((r) => ctx.fillRect(r.x, padding, r.width, r.height))
  ctx.font = "20px monospace"
  for (const l of labels) {
    ctx.textAlign = l.align
    ctx.fillText(l.value, l.x, baseline)
  }
  return {
    value: await c.convertToBlob({ type: "image/png" }),
    filename: base + ".png",
    mime: "image/png",
    metrics,
  }
}
