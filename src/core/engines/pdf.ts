import { PDFDocument, degrees } from "pdf-lib"
import { zipSync } from "fflate"
import type { Engine, Result } from "../types"
export function pageList(source: string, count: number) {
  const ids = Array.from({ length: count }, (_, i) => i),
    s = source.trim().toLowerCase()
  if (s === "all") return ids
  if (s === "odd" || s === "even")
    return ids.filter((i) => i % 2 === (s === "odd" ? 0 : 1))
  const result: number[] = []
  for (const part of s.split(",")) {
    const m = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(part.trim())
    if (!m) throw new Error("Enter page numbers or ranges such as 1, 3-5.")
    const a = Number(m[1]),
      b = Number(m[2] ?? m[1])
    if (a < 1 || a > count || b < 1 || b > count)
      throw new Error("Page selection is outside the document.")
    if (result.length + Math.abs(a - b) + 1 > 10000)
      throw new Error("Selection exceeds 10,000 pages.")
    for (let i = a; ; i += a <= b ? 1 : -1) {
      result.push(i - 1)
      if (i === b) break
    }
  }
  return result
}
async function exportPdf(pdf: PDFDocument): Promise<Result> {
  return {
    value: new Blob([new Uint8Array(await pdf.save())], {
      type: "application/pdf",
    }),
    mime: "application/pdf",
    filename: "result.pdf",
    metrics: { Pages: pdf.getPageCount() },
  }
}
export const runPdf: Engine = async (input, o, id): Promise<Result> => {
  const files = Array.isArray(input) ? input : [input as Blob]
  if (
    files.length > 200 ||
    files.reduce((n, f) => n + f.size, 0) > 64 * 1024 * 1024
  )
    throw new Error("Use up to 200 files and 64 MiB of input per job.")
  if (id === "images-to-pdf") {
    const out = await PDFDocument.create()
    for (const file of files) {
      const b = new Uint8Array(await file.arrayBuffer())
      const image = b[0] === 137 ? await out.embedPng(b) : await out.embedJpg(b)
      const [w, h] =
        o.paper === "A4"
          ? [595.28, 841.89]
          : o.paper === "Letter"
            ? [612, 792]
            : [image.width, image.height]
      const scale = Math.min(w / image.width, h / image.height)
      const width = image.width * scale,
        height = image.height * scale
      out.addPage([w, h]).drawImage(image, {
        x: (w - width) / 2,
        y: (h - height) / 2,
        width,
        height,
      })
    }
    return exportPdf(out)
  }
  const docs: PDFDocument[] = []
  for (const file of files)
    docs.push(
      await PDFDocument.load(await file.arrayBuffer(), {
        updateMetadata: false,
      }),
    )
  const doc = docs[0],
    count = doc.getPageCount(),
    total = docs.reduce((n, d) => n + d.getPageCount(), 0)
  if (total === 0 || total > 5000)
    throw new Error("Use documents with 1 to 5,000 total pages.")
  if (id === "pdf-version") {
    const header = await files[0].slice(0, 1024).text()
    const v = /%PDF-(\d\.\d)/.exec(header)?.[1]
    if (!v) throw new Error("The PDF header version was not found.")
    return { value: v, filename: "version.txt", mime: "text/plain" }
  }
  if (id === "pdf-page-counter")
    return {
      value: String(count),
      filename: "page-count.txt",
      mime: "text/plain",
      metrics: { Pages: count },
    }
  if (id === "pdf-page-dimensions")
    return {
      value: JSON.stringify(
        doc.getPages().map((p, i) => ({
          page: i + 1,
          ...p.getSize(),
          unit: "pt",
          rotation: p.getRotation().angle,
        })),
        null,
        2,
      ),
      mime: "application/json",
      filename: "dimensions.json",
    }
  if (id === "pdf-flatten") {
    doc.getForm().flatten()
    return exportPdf(doc)
  }
  const all = doc.getPageIndices(),
    selected = pageList(String(o.pages ?? "all"), count),
    set = new Set(selected)
  if (id === "pdf-rotate") {
    for (const i of set) {
      const p = doc.getPage(i)
      p.setRotation(degrees((p.getRotation().angle + Number(o.angle)) % 360))
    }
    return exportPdf(doc)
  }
  const out = await PDFDocument.create()
  if (id === "pdf-merge" || id === "pdf-interleave") {
    const batches = []
    for (const d of docs)
      batches.push(await out.copyPages(d, d.getPageIndices()))
    if (id === "pdf-merge") {
      for (const pages of batches) for (const p of pages) out.addPage(p)
    } else
      for (let i = 0; i < Math.max(...batches.map((b) => b.length)); i++)
        for (const pages of batches) if (pages[i]) out.addPage(pages[i])
    return exportPdf(out)
  }
  if (id === "pdf-split") {
    const size = Number(o.size),
      entries: Record<string, Uint8Array> = {}
    for (let i = 0; i < count; i += size) {
      const part = await PDFDocument.create()
      for (const p of await part.copyPages(doc, all.slice(i, i + size)))
        part.addPage(p)
      entries[`pages-${i + 1}-${Math.min(i + size, count)}.pdf`] =
        await part.save()
    }
    return {
      value: new Blob([new Uint8Array(zipSync(entries, { level: 0 }))], {
        type: "application/zip",
      }),
      mime: "application/zip",
      filename: "pages.zip",
      metrics: { Files: Object.keys(entries).length },
    }
  }
  const order =
    id === "pdf-reverse"
      ? all.reverse()
      : id === "pdf-delete-pages"
        ? all.filter((i) => !set.has(i))
        : id === "pdf-duplicate"
          ? all.flatMap((i) => (set.has(i) ? [i, i] : [i]))
          : selected
  if (!order.length)
    throw new Error("The result must contain at least one page.")
  if (
    id === "pdf-reorder" &&
    (order.length !== count || new Set(order).size !== count)
  )
    throw new Error("Specify every page exactly once when reordering.")
  for (const p of await out.copyPages(doc, order)) out.addPage(p)
  return exportPdf(out)
}
