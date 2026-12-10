import {
  PDFDocument,
  PDFTextField,
  PDFCheckBox,
  PDFDropdown,
  PDFRadioGroup,
  degrees,
  StandardFonts,
  rgb,
} from "pdf-lib"
import { zipSync } from "fflate"
import { openPdf, type PdfDoc } from "./pdf-render"
import { drawPdfPage, capturePage } from "./pdf-reader"
import { pageList } from "./pdf-pages"
import type { Engine, Options } from "../types"
export type Mark = {
  kind: string
  x: number
  y: number
  w: number
  h: number
  text?: string
  color?: string
  image?: string
  points?: number[][]
  size?: number
}
export type EditPage = {
  source: number
  page: number
  rotation: number
  marks: Mark[]
  crop?: number[]
}
export function blankPage(): EditPage {
  return { source: -1, page: 1, rotation: 0, marks: [] }
}
export async function readEditSource(file: Blob) {
  const bytes = await file.arrayBuffer()
  if (new Uint8Array(bytes, 0, Math.min(4, bytes.byteLength))[0] === 37)
    return PDFDocument.load(bytes, { updateMetadata: false })
  const pdf = await PDFDocument.create(),
    im =
      new Uint8Array(bytes)[0] === 137
        ? await pdf.embedPng(bytes)
        : await pdf.embedJpg(bytes)
  pdf
    .addPage([im.width, im.height])
    .drawImage(im, { x: 0, y: 0, width: im.width, height: im.height })
  return pdf
}
export async function editSources(files: Blob[]) {
  const docs: PDFDocument[] = []
  for (const f of files) docs.push(await readEditSource(f))
  return docs
}
export function defaultPages(docs: PDFDocument[]): EditPage[] {
  return docs.flatMap((d, source) =>
    d
      .getPageIndices()
      .map((i) => ({ source, page: i + 1, rotation: 0, marks: [] })),
  )
}
function editPlan(raw: string, docs: PDFDocument[]): EditPage[] {
  const p: EditPage[] = raw ? JSON.parse(raw) : defaultPages(docs)
  if (!Array.isArray(p) || !p.length || p.length > 5000)
    throw new Error("Choose between 1 and 5,000 output pages.")
  for (const e of p) {
    if (
      !Number.isInteger(e.source) ||
      e.source < -1 ||
      !Number.isInteger(e.page) ||
      e.page < 1 ||
      (e.source !== -1 &&
        (!docs[e.source] || e.page > docs[e.source].getPageCount())) ||
      ![0, 90, 180, 270].includes(e.rotation) ||
      !Array.isArray(e.marks) ||
      e.marks.length > 2000
    )
      throw new Error("Invalid page edits.")
    if (
      e.crop &&
      (!Array.isArray(e.crop) ||
        e.crop.length !== 4 ||
        e.crop.some((n) => !Number.isFinite(n) || n < 0))
    )
      throw new Error("Invalid crop margins.")
    for (const m of e.marks) {
      if (
        ![
          "Redact",
          "Highlight",
          "Rectangle",
          "Ellipse",
          "Text",
          "Replace text",
          "Comment",
          "Signature",
          "Image",
          "Draw",
          "Line",
        ].includes(m.kind) ||
        ![m.x, m.y, m.w, m.h].every(
          (v) => Number.isFinite(v) && v >= 0 && v <= 1,
        ) ||
        m.w <= 0 ||
        m.h <= 0 ||
        m.x + m.w > 1.00001 ||
        m.y + m.h > 1.00001
      )
        throw new Error("Invalid page annotation.")
    }
  }
  return p
}
export async function paintMark(
  ctx: CanvasRenderingContext2D,
  m: Mark,
  w: number,
  h: number,
) {
  const x = m.x * w,
    y = m.y * h,
    mw = m.w * w,
    mh = m.h * h
  ctx.save()
  try {
    ctx.fillStyle = m.color || "#111111"
    ctx.strokeStyle = m.color || "#111111"
    ctx.lineWidth = Math.max(1, w / 400)
    if (m.kind === "Redact") {
      ctx.fillStyle = "#000"
      ctx.fillRect(
        Math.floor(x),
        Math.floor(y),
        Math.ceil(x + mw) - Math.floor(x),
        Math.ceil(y + mh) - Math.floor(y),
      )
    } else if (m.kind === "Highlight") {
      ctx.globalAlpha = 0.38
      ctx.fillStyle = m.color || "#ffd64d"
      ctx.fillRect(x, y, mw, mh)
    } else if (m.kind === "Rectangle") ctx.strokeRect(x, y, mw, mh)
    else if (m.kind === "Ellipse") {
      ctx.beginPath()
      ctx.ellipse(x + mw / 2, y + mh / 2, mw / 2, mh / 2, 0, 0, Math.PI * 2)
      ctx.stroke()
    } else if (m.kind === "Draw" || m.kind === "Line") {
      const pts = m.points || [
        [0, 0],
        [1, 1],
      ]
      ctx.beginPath()
      pts.forEach(([px, py], i) =>
        i
          ? ctx.lineTo(x + mw * px, y + mh * py)
          : ctx.moveTo(x + mw * px, y + mh * py),
      )
      ctx.lineCap = "round"
      ctx.stroke()
    } else if (m.image) {
      if (!/^data:image\/(png|jpeg);base64,/i.test(m.image))
        throw new Error("Choose a PNG or JPEG annotation.")
      const im = new Image()
      im.src = m.image
      await im.decode()
      ctx.drawImage(im, x, y, mw, mh)
    } else {
      if (m.kind === "Replace text" || m.kind === "Comment") {
        ctx.fillStyle = m.kind === "Comment" ? "#ffef92" : "white"
        ctx.fillRect(x, y, mw, mh)
      }
      ctx.fillStyle = m.color || "#111"
      const lines = (m.text || "").split("\n"),
        sz = Math.max(
          1,
          Math.min(mh / lines.length, ((m.size || 18) * w) / 612),
        )
      ctx.font =
        (m.kind === "Signature" ? "italic " : "") +
        sz +
        "px " +
        (m.kind === "Signature" ? "cursive" : "sans-serif")
      ctx.textBaseline = "top"
      lines.forEach((l, i) => ctx.fillText(l, x, y + i * sz, mw))
    }
  } finally {
    ctx.restore()
  }
}
function applyForms(docs: PDFDocument[], raw: string) {
  const data: unknown = JSON.parse(raw)
  if (!data || typeof data !== "object" || Array.isArray(data))
    throw new Error("Invalid form values.")
  for (const [k, v] of Object.entries(data)) {
    const split = k.indexOf(":"),
      doc = docs[Number(k.slice(0, split))],
      f = doc?.getForm().getField(k.slice(split + 1))
    if (f instanceof PDFTextField) f.setText(String(v))
    else if (f instanceof PDFCheckBox) {
      if (v) f.check()
      else f.uncheck()
    } else if (f instanceof PDFDropdown || f instanceof PDFRadioGroup)
      f.select(String(v))
  }
  if (Object.keys(data).length) for (const d of docs) d.getForm().flatten()
}
async function assemble(files: Blob[], o: Options, signal?: AbortSignal) {
  const docs = await editSources(files),
    rows = editPlan(String(o.pages), docs),
    out = await PDFDocument.create(),
    views = new Map<number, PdfDoc>(),
    secure = rows.some((e) => e.marks.some((m) => m.kind === "Redact"))
  applyForms(docs, String(o.forms))
  if (o.title) out.setTitle(String(o.title))
  if (o.author) out.setAuthor(String(o.author))
  const font = secure ? await out.embedFont(StandardFonts.Helvetica) : null
  async function viewOf(index: number) {
    let doc = views.get(index)
    if (!doc) {
      doc = await openPdf(
        new Blob([Uint8Array.from(await docs[index].save())], {
          type: "application/pdf",
        }),
        signal,
      )
      views.set(index, doc)
    }
    return doc
  }
  try {
    for (const row of rows) {
      signal?.throwIfAborted()
      const original = docs[row.source]?.getPage(row.page - 1),
        box = original?.getCropBox() || {
          x: 0,
          y: 0,
          width: 595.28,
          height: 841.89,
        },
        rot = (((original?.getRotation().angle || 0) % 360) + 360) % 360,
        swap = rot === 90 || rot === 270,
        dw = swap ? box.height : box.width,
        dh = swap ? box.width : box.height,
        flat = secure || o.flatten,
        redacted = row.marks.some((m) => m.kind === "Redact")
      let page
      if (!flat && original)
        page = out.addPage(
          (await out.copyPages(docs[row.source], [row.page - 1]))[0],
        )
      else page = out.addPage([dw, dh])
      if (row.marks.length || flat) {
        const scale = Number(o.dpi) / 72,
          view = row.source >= 0 && flat ? await viewOf(row.source) : null
        const c = view
          ? await drawPdfPage(view, row.page, scale, signal)
          : document.createElement("canvas")
        if (!view) {
          if (dw * dh * scale * scale > 48e6)
            throw new Error("Page is too large at this resolution.")
          c.width = Math.max(1, Math.round(dw * scale))
          c.height = Math.max(1, Math.round(dh * scale))
        }
        const ctx = c.getContext("2d")!
        if (flat && !view) {
          ctx.fillStyle = "white"
          ctx.fillRect(0, 0, c.width, c.height)
        }
        try {
          for (const m of row.marks) await paintMark(ctx, m, c.width, c.height)
          const png = await out.embedPng(
            await (await capturePage(c)).arrayBuffer(),
          )
          const x = flat
              ? 0
              : box.x + ([90, 180].includes(rot) ? box.width : 0),
            y = flat ? 0 : box.y + ([180, 270].includes(rot) ? box.height : 0)
          page.drawImage(png, {
            x,
            y,
            width: dw,
            height: dh,
            rotate: degrees(flat ? 0 : rot),
          })
          // Rebuild unmarked pages from clean pixels and visible text only. Never copy original objects into a redacted output.
          if (secure && !redacted && !o.flatten && view && font) {
            const p = await view.getPage(row.page),
              viewport = p.getViewport({ scale: 1 }),
              items = await p.getTextContent()
            for (const it of items.items) {
              if (!("str" in it) || !it.str) continue
              const [x, y] = viewport.convertToViewportPoint(
                it.transform[4],
                it.transform[5],
              )
              if (x < 0 || x > dw || y < 0 || y > dh) continue
              try {
                font.encodeText(it.str)
                page.drawText(it.str, {
                  x,
                  y: dh - y,
                  font,
                  size: Math.max(1, it.height),
                  opacity: 0,
                  color: rgb(0, 0, 0),
                })
              } catch {
                /* Standard PDF fonts cover Latin text. */
              }
            }
          }
        } finally {
          c.width = c.height = 0
        }
      }
      if (row.crop) {
        const [top, right, bottom, left] = row.crop,
          b = page.getCropBox()
        if (left + right >= b.width || top + bottom >= b.height)
          throw new Error("Crop margins exceed the page.")
        page.setCropBox(
          b.x + left,
          b.y + bottom,
          b.width - left - right,
          b.height - top - bottom,
        )
      }
      page.setRotation(degrees(((flat ? 0 : rot) + row.rotation) % 360))
    }
    return {
      value: new Blob([Uint8Array.from(await out.save())], {
        type: "application/pdf",
      }),
      filename: secure ? "redacted.pdf" : "edited.pdf",
      mime: "application/pdf",
      metrics: { Pages: rows.length },
    }
  } finally {
    for (const v of views.values()) await v.loadingTask.destroy()
  }
}
export const runPdfEdit: Engine = async (input, o, id, ctx) => {
  if (id !== "pdf-delete-blank")
    return assemble(
      Array.isArray(input) ? input : [input as Blob],
      o,
      ctx?.signal,
    )
  const doc = await PDFDocument.load(await (input as Blob).arrayBuffer()),
    count = doc.getPageCount(),
    all = doc.getPageIndices(),
    mode = String(o.mode)
  let groups: number[][]
  if (mode === "Each" || mode === "Every N") {
    const size = mode === "Each" ? 1 : Number(o.size)
    groups = Array.from({ length: Math.ceil(count / size) }, (_, i) =>
      all.slice(i * size, (i + 1) * size),
    )
  } else if (mode === "Ranges")
    groups = String(o.pages)
      .split(",")
      .map((s) => pageList(s, count))
  else {
    const ids = new Set(pageList(String(o.pages), count))
    groups = [all.filter((i) => (mode === "Remove" ? !ids.has(i) : ids.has(i)))]
  }
  const files: Record<string, Uint8Array> = Object.create(null)
  for (const [i, indices] of groups.entries()) {
    if (!indices.length)
      throw new Error("The output must contain at least one page.")
    const part = await PDFDocument.create()
    for (const p of await part.copyPages(doc, indices)) part.addPage(p)
    const bytes = Uint8Array.from(await part.save())
    if (groups.length === 1)
      return {
        value: new Blob([bytes], { type: "application/pdf" }),
        mime: "application/pdf",
        filename: "pages.pdf",
      }
    files["pages-" + (i + 1) + ".pdf"] = bytes
  }
  return {
    value: new Blob([Uint8Array.from(zipSync(files, { level: 0 }))], {
      type: "application/zip",
    }),
    mime: "application/zip",
    filename: "pages.zip",
  }
}
