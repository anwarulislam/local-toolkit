import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib"
import type { Engine } from "../types"
import { positions } from "./pdf-stamp-specs"
import { stampPages, stampText, uprightBox } from "./pdf-stamp-text"
export const runPdfStamp: Engine = async (input, o, id) => {
  const f = input as Blob,
    name = (f as File).name || "document.pdf",
    hex = String(o.color)
  if (!f.size || f.size > 64 * 1024 * 1024)
    throw new Error("Choose a PDF up to 64 MiB.")
  if (!/^#[a-f\d]{6}$/i.test(hex))
    throw new Error("Enter a six-digit hex color.")
  const doc = await PDFDocument.load(await f.arrayBuffer(), {
      updateMetadata: false,
    }),
    count = doc.getPageCount()
  if (!count || count > 5000)
    throw new Error("Use a document with 1 to 5,000 pages.")
  const selected = stampPages(String(o.pages), count),
    water = id === "pdf-watermark",
    num = id === "pdf-page-numbers",
    size = Number(o.size),
    margin = Number(o.margin),
    now = new Date(),
    color = rgb(
      parseInt(hex.slice(1, 3), 16) / 255,
      parseInt(hex.slice(3, 5), 16) / 255,
      parseInt(hex.slice(5), 16) / 255,
    ),
    font = await doc.embedFont(
      water
        ? StandardFonts.HelveticaBold
        : o.font === "Mono"
          ? StandardFonts.Courier
          : o.font === "Serif"
            ? StandardFonts.TimesRoman
            : StandardFonts.Helvetica,
    )
  if (!selected.length) throw new Error("No pages match this selection.")
  const templates = water
    ? [String(o.text)]
    : num
      ? [String(o.format)]
      : positions.map((_, j) => String(o["slot" + j]))
  if (!templates.some((v) => v.trim()))
    throw new Error("Enter text to stamp on the PDF.")
  if (templates.some((v) => v.length > 2048))
    throw new Error("Keep each stamp within 2,048 characters.")
  for (const [i, idx] of selected.entries()) {
    const page = doc.getPage(idx),
      box = uprightBox(page.getCropBox(), page.getRotation().angle),
      { width: w, height: h } = box
    for (const [j, template] of templates.entries()) {
      if (!template) continue
      const text = water
        ? template
        : stampText(template, o, i, selected.length, name, now)
      let tw: number
      try {
        tw = font.widthOfTextAtSize(text, size)
      } catch {
        throw new Error(
          "The selected PDF font cannot represent a character in the stamp. Choose text supported by the standard Latin PDF fonts.",
        )
      }
      const pos = num ? positions.indexOf(String(o.position)) : j,
        angle = water ? Number(o.angle) : 0,
        rad = (angle * Math.PI) / 180,
        x = water
          ? (w - tw * Math.cos(rad)) / 2 + size * 0.35 * Math.sin(rad)
          : pos % 3 === 0
            ? margin
            : pos % 3 === 1
              ? (w - tw) / 2
              : w - margin - tw,
        y = water
          ? (h - tw * Math.sin(rad)) / 2 - size * 0.35 * Math.cos(rad)
          : pos < 3
            ? h - margin - size
            : margin,
        [px, py] = box.point(x, y)
      page.drawText(text, {
        x: px,
        y: py,
        font,
        size,
        color,
        rotate: degrees(box.rotation + angle),
        ...(water ? { opacity: Number(o.opacity) / 100 } : {}),
      })
    }
  }
  const suffix = water
    ? "watermarked"
    : num
      ? "numbered"
      : id === "pdf-bates"
        ? "bates"
        : "stamped"
  return {
    value: new Blob([new Uint8Array(await doc.save())], {
      type: "application/pdf",
    }),
    mime: "application/pdf",
    filename: name.replace(/\.pdf$/i, "") + "-" + suffix + ".pdf",
    metrics: { Pages: count, "Stamped pages": selected.length },
  }
}
