import type { PDFDocumentProxy } from "pdfjs-dist"
import { zipSync } from "fflate"
import { pageList } from "./pdf-pages"
import { isRasterPdf } from "./pdf-render-specs"
import type { Engine, Options, Result, RunContext } from "../types"
export type PdfDoc = PDFDocumentProxy
let assetRoot = "/vendor/pdfjs/"
export function setPdfAssetRoot(url: string) {
  assetRoot = url.endsWith("/") ? url : url + "/"
}
export async function openPdf(file: Blob, signal?: AbortSignal) {
  if (typeof document === "undefined")
    throw new Error(
      "Open this PDF tool in a browser with the Local Toolkit PDF.js assets installed.",
    )
  if (!file.size || file.size > 128 * 1024 * 1024)
    throw new Error("Choose a nonempty PDF up to 128 MiB.")
  const base = new URL(assetRoot, document.baseURI).href
  const url = base + "pdf.min.mjs",
    pdfjs: typeof import("pdfjs-dist") = await import(
      /* webpackIgnore: true */ url
    )
  pdfjs.GlobalWorkerOptions.workerSrc = base + "pdf.worker.min.mjs"
  signal?.throwIfAborted()
  const task = pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    wasmUrl: base + "wasm/",
    cMapUrl: base + "cmaps/",
    cMapPacked: true,
    standardFontDataUrl: base + "standard_fonts/",
    iccUrl: base + "iccs/",
    enableXfa: false,
  })
  const abort = () => {
    void task.destroy()
  }
  signal?.addEventListener("abort", abort, { once: true })
  try {
    if (signal?.aborted) {
      abort()
      signal.throwIfAborted()
    }
    return await task.promise
  } catch (e) {
    await task.destroy().catch(() => {})
    throw e
  } finally {
    signal?.removeEventListener("abort", abort)
  }
}
export async function pdfTextPages(doc: PdfDoc, signal?: AbortSignal) {
  const pages: string[] = []
  for (let i = 1; i <= doc.numPages; i++) {
    signal?.throwIfAborted()
    const page = await doc.getPage(i)
    try {
      const data = await page.getTextContent()
      let text = ""
      for (const token of data.items) {
        if ("str" in token) {
          if (text && !/\s$/.test(text) && token.str) text += " "
          text += token.str
          if (token.hasEOL) text += "\n"
        }
      }
      pages.push(text.trim())
    } finally {
      page.cleanup()
    }
  }
  return pages
}
const escape = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  )
export function pdfTextReport(pages: string[]) {
  const perPage = pages.map((s, i) => ({
    page: i + 1,
    words: s.trim() ? s.trim().split(/\s+/).length : 0,
    characters: [...s.replace(/\s/g, "")].length,
    lines: s ? s.split(/\n/).filter((v) => v.trim()).length : 0,
  }))
  const words = perPage.reduce((n, p) => n + p.words, 0),
    metrics = {
      Words: words,
      "Characters (no spaces)": perPage.reduce((n, p) => n + p.characters, 0),
      "Reading time": Math.ceil(words / 200) + " min",
      "Speaking time": Math.ceil(words / 130) + " min",
      Pages: pages.length,
      "Words per page": Number((words / (pages.length || 1)).toFixed(1)),
      Lines: perPage.reduce((n, p) => n + p.lines, 0),
      "Pages without text": perPage.filter((p) => !p.words).length,
    }
  return { metrics, perPage }
}
export function exportPdfText(
  id: string,
  pages: string[],
  o: Options,
  stem: string,
): Result {
  const report = pdfTextReport(pages)
  if (id === "pdf-to-text")
    return {
      value: pages
        .map((s, i) => (o.breaks ? "--- Page " + (i + 1) + " ---\n" : "") + s)
        .join("\n\n"),
      metrics: report.metrics,
      filename: stem + ".txt",
      mime: "text/plain",
    }
  if (id === "pdf-to-html")
    return {
      value:
        '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><title>' +
        escape(stem) +
        "</title><style>body{font:1rem/1.6 system-ui,sans-serif;max-width:48rem;margin:2.5rem auto;padding:0 1rem}section+section{border-top:1px dashed #bbb;margin-top:1.5rem;padding-top:.5rem}</style></head><body>" +
        pages
          .map(
            (s, i) =>
              '<section aria-label="Page ' +
              (i + 1) +
              '">' +
              s
                .split(/\n+/)
                .map((line) => "<p>" + escape(line) + "</p>")
                .join("\n") +
              "</section>",
          )
          .join("\n") +
        "</body></html>",
      filename: stem + ".html",
      metrics: report.metrics,
      mime: "text/html",
    }
  return {
    value: JSON.stringify(report, null, 2),
    metrics: report.metrics,
    filename: stem + "-word-count.json",
    mime: "application/json",
  }
}
export function pdfSelection(source: string, count: number) {
  return [...new Set(pageList(source.trim() || "all", count))]
}
export async function renderPdf(
  doc: PdfDoc,
  o: Options,
  stem: string,
  context: RunContext = {},
): Promise<Result> {
  const selected = pdfSelection(String(o.pages), doc.numPages),
    dpi = parseInt(String(o.resolution), 10),
    fmt =
      o.format === "WebP"
        ? "webp"
        : o.format === "JPEG (smaller)"
          ? "jpg"
          : "png",
    mime = "image/" + (fmt === "jpg" ? "jpeg" : fmt),
    entries: Record<string, Uint8Array<ArrayBuffer>> = Object.create(null)
  let bytes = 0
  for (const [index, number] of selected.entries()) {
    context.signal?.throwIfAborted()
    const p = await doc.getPage(number + 1),
      canvas = document.createElement("canvas"),
      view = p.getViewport({ scale: dpi / 72 })
    try {
      if (
        view.width * view.height > 48e6 ||
        Math.max(view.width, view.height) > 16384
      )
        throw new Error(
          "This page is too large at the selected DPI. Choose a lower resolution.",
        )
      canvas.width = Math.max(1, Math.round(view.width))
      canvas.height = Math.max(1, Math.round(view.height))
      const render = p.render({ canvas, viewport: view, background: "white" }),
        abort = () => render.cancel()
      context.signal?.addEventListener("abort", abort, { once: true })
      try {
        if (context.signal?.aborted) abort()
        await render.promise
      } finally {
        context.signal?.removeEventListener("abort", abort)
      }
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (b) =>
            b && b.type === mime
              ? resolve(b)
              : reject(new Error("This browser could not encode " + fmt + ".")),
          mime,
          Number(o.quality) / 100,
        ),
      )
      context.signal?.throwIfAborted()
      const filename = stem + "-page-" + (number + 1) + "." + fmt
      context.onItem?.({ name: filename, index, bytes: blob.size })
      if (selected.length === 1)
        return { value: blob, filename, mime, metrics: { Pages: 1 } }
      bytes += blob.size
      if (bytes > 256e6) throw new Error("Export fewer pages in one ZIP.")
      entries[filename] = new Uint8Array(await blob.arrayBuffer())
    } finally {
      canvas.width = canvas.height = 0
      p.cleanup()
    }
  }
  context.signal?.throwIfAborted()
  return {
    value: new Blob([new Uint8Array(zipSync(entries, { level: 0 }))], {
      type: "application/zip",
    }),
    filename: stem + "-images.zip",
    mime: "application/zip",
    metrics: { Pages: selected.length },
  }
}
export const runPdfRender: Engine = async (input, o, id, context) => {
  const file = input as File,
    doc = await openPdf(file, context?.signal),
    stem = file.name?.replace(/\.pdf$/i, "") || "document"
  try {
    return isRasterPdf(id)
      ? await renderPdf(doc, o, stem, context)
      : exportPdfText(id, await pdfTextPages(doc, context?.signal), o, stem)
  } finally {
    await doc.loadingTask.destroy()
  }
}
