import type {
  TDocumentDefinitions,
  Content,
  TableCell,
} from "pdfmake/interfaces"
import type { Engine } from "../types"
import { documents } from "./business-specs"
import { readDocument, summarize, type BusinessDoc } from "./business-model"
import { docInfo, documentHtml, footnotes } from "./business-layout"
export async function documentPdf(id: string, d: BusinessDoc) {
  const [{ default: pdf }, { default: fonts }] = await Promise.all([
    import("pdfmake/build/pdfmake"),
    import("pdfmake/build/vfs_fonts"),
  ])
  pdf.addVirtualFileSystem(fonts)
  const t = documents[id],
    s = summarize(id, d),
    description = s.headers.indexOf("Description")
  const table: TableCell[][] = [
    s.headers.map((text, i) => ({
      text: text.toUpperCase(),
      fillColor: "#161616",
      color: "white",
      bold: true,
      alignment: i === description ? "left" : "right",
    })),
    ...s.rows.map((r) =>
      r.map((text, i): TableCell => ({
        text,
        alignment: i === description ? "left" : "right",
      })),
    ),
  ]
  const content: Content[] = [
    {
      columns: [
        { text: t.title.toUpperCase(), bold: true, fontSize: 26, width: "*" },
        {
          stack: [{ text: d.fromName, bold: true }, d.fromAddress],
          alignment: "right",
          width: "45%",
        },
      ],
      margin: [0, 0, 0, 12],
    },
    {
      canvas: [
        {
          type: "line",
          x1: 0,
          x2: d.paper === "A4" ? 505 : 522,
          y1: 0,
          y2: 0,
          lineWidth: 2,
        },
      ],
    },
    {
      columns: [
        {
          stack: [
            { text: t.to.toUpperCase(), style: "label" },
            { text: d.toName, bold: true },
            d.toAddress,
          ],
        },
        {
          stack: docInfo(id, d).map(([k, v]) => ({
            text: [{ text: k.toUpperCase() + " ", style: "label" }, v],
          })),
          alignment: "right",
        },
      ],
      margin: [0, 16, 0, 16],
    },
    {
      table: {
        headerRows: 1,
        widths: s.headers.map((_, i) => (i === description ? "*" : "auto")),
        body: table,
      },
      layout: "lightHorizontalLines",
    },
  ]
  if (s.totals.length)
    content.push({
      columns: [
        { width: "*", text: "" },
        {
          width: "68%",
          table: {
            widths: ["*", "auto"],
            body: s.totals.map(([k, v], i) =>
              [k, v].map((text, j): TableCell => ({
                text,
                alignment: j ? "right" : "left",
                bold: i === s.totals.length - 1,
                fillColor: i === s.totals.length - 1 ? "#ffe174" : undefined,
              })),
            ),
          },
          layout: "lightHorizontalLines",
        },
      ],
      margin: [0, 12, 0, 16],
    })
  for (const [k, v] of footnotes(id, d))
    content.push(
      { text: k.toUpperCase(), style: "label", margin: [0, 9, 0, 0] },
      { text: v },
    )
  const def: TDocumentDefinitions = {
    pageSize: d.paper === "A4" ? "A4" : "LETTER",
    pageMargins: [45, 42, 45, 42],
    info: { title: t.title + " " + d.number },
    defaultStyle: { fontSize: 10 },
    styles: { label: { bold: true, fontSize: 8, color: "#555555" } },
    content,
  }
  const bytes = await pdf.createPdf(def).getBuffer()
  return new Blob([Uint8Array.from(bytes)], { type: "application/pdf" })
}
export const runBusiness: Engine = async (input, o, id) => {
  const d = readDocument(id, String(input)),
    s = summarize(id, d),
    format = String(o.format),
    name = (d.number.trim() || documents[id].prefix)
      .replace(/[^\p{L}\p{N}_.-]+/gu, "-")
      .slice(0, 120)
  return {
    filename: name + "." + format.toLowerCase(),
    mime:
      format === "PDF"
        ? "application/pdf"
        : format === "HTML"
          ? "text/html"
          : "application/json",
    value:
      format === "PDF"
        ? await documentPdf(id, d)
        : format === "HTML"
          ? documentHtml(id, d)
          : JSON.stringify(d, null, 2),
    metrics: {
      items: d.items.length,
      ...(id === "packing-slip" ? { units: s.units } : { total: s.total }),
    },
  }
}
