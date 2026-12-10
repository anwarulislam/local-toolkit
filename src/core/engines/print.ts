import { unified } from "unified"
import parse from "rehype-parse"
import sanitize, { defaultSchema } from "rehype-sanitize"
import stringify from "rehype-stringify"
import { renderMarkdown, standaloneHtml } from "./markdown"
import type { Engine, Options } from "../types"
const escape = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
export function printBody(s: string, o: Options) {
  const raw =
    o.source === "Text"
      ? "<pre>" + escape(s) + "</pre>"
      : o.source === "Markdown"
        ? renderMarkdown(s)
        : s
  return (
    (o.title ? "<h1>" + escape(String(o.title)) + "</h1>" : "") +
    String(
      unified()
        .use(parse, { fragment: true })
        .use(sanitize, {
          ...defaultSchema,
          tagNames: defaultSchema.tagNames?.filter((t) => t !== "img"),
        })
        .use(stringify)
        .processSync(raw),
    )
  )
}
export function printPreview(s: string, o: Options) {
  const family =
    o.font === "Mono"
      ? "monospace"
      : o.font === "Serif"
        ? "serif"
        : "sans-serif"
  return standaloneHtml(printBody(s, o)).replace(
    "</style>",
    `@page{size:${o.paper};margin:${Number(o.margin)}pt}body{max-width:none;font-family:${family};font-size:${Number(o.size)}pt}pre{font:inherit;white-space:pre-wrap;background:none;padding:0}@media print{body{margin:0;padding:0}}</style>`,
  )
}
export const runPrint: Engine = async (input, o) => {
  const s = String(input)
  if (!s.trim()) throw new Error("Enter some source text.")
  if (o.source === "Text") {
    const { jsPDF } = await import("jspdf"),
      pdf = new jsPDF({ unit: "pt", format: String(o.paper).toLowerCase() }),
      m = Number(o.margin),
      size = Number(o.size),
      h = pdf.internal.pageSize.getHeight(),
      w = pdf.internal.pageSize.getWidth()
    pdf.setFont(
      o.font === "Serif"
        ? "times"
        : o.font === "Mono"
          ? "courier"
          : "helvetica",
    )
    pdf.setFontSize(size)
    const lines: string[] = pdf.splitTextToSize(
      (o.title ? o.title + "\n\n" : "") + s,
      w - 2 * m,
    )
    let y = m + size,
      page = 1
    for (const line of lines) {
      if (y > h - m) {
        pdf.addPage()
        page++
        y = m + size
      }
      pdf.text(line, m, y)
      y += size * 1.35
    }
    if (o.numbers)
      for (let i = 1; i <= page; i++) {
        pdf.setPage(i)
        pdf.text(String(i), w / 2, h - m / 2, { align: "center" })
      }
    return {
      value: pdf.output("blob"),
      mime: "application/pdf",
      filename: "document.pdf",
    }
  }
  const [{ default: convert }, { default: pdf }, { default: fonts }] =
    await Promise.all([
      import("html-to-pdfmake"),
      import("pdfmake/build/pdfmake"),
      import("pdfmake/build/vfs_fonts"),
    ])
  pdf.addVirtualFileSystem(fonts)
  const bytes = await pdf
    .createPdf({
      pageSize: o.paper === "A4" ? "A4" : "LETTER",
      pageMargins: Number(o.margin),
      content: convert(printBody(s, o)),
      defaultStyle: { fontSize: Number(o.size) },
      footer: o.numbers
        ? (page) => ({ text: String(page), alignment: "center" })
        : undefined,
    })
    .getBuffer()
  return {
    value: new Blob([Uint8Array.from(bytes)], { type: "application/pdf" }),
    mime: "application/pdf",
    filename: "document.pdf",
  }
}
