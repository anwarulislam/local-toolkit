import { PDFDocument, degrees, rgb, type PDFPage } from "pdf-lib"
import { stampPages } from "./pdf-stamp-text"
import {
  mm,
  visualInsets,
  visibleBox,
  paperSize,
  refit,
  bookletOrder,
} from "./pdf-layout-box"
import { sides } from "./pdf-layout-specs"
import type { Engine, Options } from "../types"
async function impose(
  d: PDFDocument,
  indices: number[],
  o: Options,
  book: boolean,
) {
  const out = await PDFDocument.create(),
    first = visibleBox(d.getPage(indices[0])),
    per = book ? 2 : Number(o.per),
    [cols, rows] = (
      {
        2: [2, 1],
        4: [2, 2],
        6: [3, 2],
        8: [4, 2],
        9: [3, 3],
        16: [4, 4],
      } as Record<number, number[]>
    )[per],
    [w, h] =
      book && o.paper === "Same as pages"
        ? [first.w * 2, first.h]
        : paperSize(
            String(o.paper),
            [first.w, first.h],
            book ? "Landscape" : String(o.orientation),
            cols > rows,
          ),
    margin = Number(o.margin) * mm,
    gap = Number(o.gap) * mm,
    cw = (w - 2 * margin - (cols - 1) * gap) / cols,
    ch = (h - 2 * margin - (rows - 1) * gap) / rows
  if (cw <= 0 || ch <= 0)
    throw new Error("The margin or gap leaves no printable area.")
  const sheets = book
    ? bookletOrder(indices.length).map((pair) =>
        pair.map((j) => (j === null ? null : indices[j])),
      )
    : Array.from({ length: Math.ceil(indices.length / per) }, (_, i) =>
        indices.slice(i * per, i * per + per),
      )
  for (const sheet of sheets) {
    const target = out.addPage([w, h])
    for (const [slot, idx] of sheet.entries()) {
      if (idx === null) continue
      const src = d.getPage(idx),
        { box, r, w: sw, h: sh } = visibleBox(src),
        across = book || o.order === "Across ⟶",
        col = across ? slot % cols : Math.floor(slot / rows),
        row = across ? Math.floor(slot / cols) : slot % rows,
        z = Math.min(cw / sw, ch / sh),
        dw = sw * z,
        dh = sh * z,
        x = margin + col * (cw + gap) + (cw - dw) / 2,
        y = h - margin - ch - row * (ch + gap) + (ch - dh) / 2
      if (src.node.Contents()) {
        const im = await out.embedPage(src, {
          left: box.x,
          bottom: box.y,
          right: box.x + box.width,
          top: box.y + box.height,
        })
        target.drawPage(im, {
          x: x + (r === 180 || r === 270 ? dw : 0),
          y: y + (r === 90 || r === 180 ? dh : 0),
          xScale: z,
          yScale: z,
          rotate: degrees(-r),
        })
      }
      if (o.border)
        target.drawRectangle({
          x,
          y,
          width: dw,
          height: dh,
          borderWidth: 0.5,
          borderColor: rgb(0.6, 0.6, 0.6),
        })
    }
  }
  return out
}
function change(p: PDFPage, id: string, o: Options, idx: number) {
  const { box, r, w, h } = visibleBox(p),
    swap = r % 180 !== 0
  if (id === "pdf-resize") {
    const [width, height] = paperSize(
      String(o.paper),
      [w, h],
      String(o.orientation),
      w > h,
    )
    refit(
      p,
      box,
      swap ? height : width,
      swap ? width : height,
      Array(4).fill(Number(o.margin) * mm),
    )
    return
  }
  const ins = visualInsets(
      sides.map((k) => Number(o[k]) * mm),
      r,
    ),
    [t, right, b, l] = ins
  if (id === "pdf-crop") {
    if (box.width <= l + right || box.height <= t + b)
      throw new Error(
        "The crop margins are larger than page " + (idx + 1) + ".",
      )
    p.setCropBox(
      box.x + l,
      box.y + b,
      box.width - l - right,
      box.height - t - b,
    )
  } else {
    const enlarge = o.mode === "Enlarge pages"
    refit(
      p,
      box,
      box.width + (enlarge ? l + right : 0),
      box.height + (enlarge ? t + b : 0),
      ins,
    )
  }
}
export const runPdfLayout: Engine = async (input, o, id) => {
  const file = input as Blob
  if (!file.size || file.size > 64 * 1024 * 1024)
    throw new Error("Choose a PDF up to 64 MiB.")
  const doc = await PDFDocument.load(await file.arrayBuffer(), {
      updateMetadata: false,
    }),
    count = doc.getPageCount()
  if (!count || count > 5000)
    throw new Error("Use a document with 1 to 5,000 pages.")
  const sel = stampPages(String(o.pages || "all"), count)
  if (!sel.length) throw new Error("No pages match this selection.")
  let out = doc
  if (id === "pdf-booklet" || id === "pdf-n-up")
    out = await impose(doc, sel, o, id === "pdf-booklet")
  else for (const idx of sel) change(doc.getPage(idx), id, o, idx)
  const value = new Blob([new Uint8Array(await out.save())], {
      type: "application/pdf",
    }),
    suffix =
      id === "pdf-resize"
        ? "resized"
        : id === "pdf-crop"
          ? "cropped"
          : id.slice(4)
  return {
    value,
    mime: value.type,
    filename:
      ((file as File).name || "document").replace(/\.pdf$/i, "") +
      "-" +
      suffix +
      ".pdf",
    metrics: { Pages: out.getPageCount(), Bytes: value.size },
  }
}
