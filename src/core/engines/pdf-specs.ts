import { select, numeric, type Field, type Spec } from "../types"
const range = (initial: string): Field => ({
  key: "pages",
  type: "text",
  label: "Pages (1, 3-5, odd, even or all)",
  initial,
})
const pdf = (id: string, fields: Field[] = [], multiple = false): Spec => ({
  id,
  input: multiple ? "files" : "file",
  accept: ".pdf,application/pdf",
  fields,
  note: "Use unlocked PDFs. Page assembly copies page content. Document-level forms, bookmarks and digital signatures may not survive a rewrite.",
})
export const pdfSpecs = [
  pdf("pdf-merge", [], true),
  pdf("pdf-interleave", [], true),
  pdf("pdf-page-counter"),
  pdf("pdf-page-dimensions"),
  pdf("pdf-version"),
  pdf("pdf-extract", [range("1")]),
  pdf("pdf-extract-odd-even", [select("pages", "Pages", ["odd", "even"])]),
  pdf("pdf-reorder", [range("all")]),
  pdf("pdf-reverse"),
  pdf("pdf-delete-pages", [range("1")]),
  pdf("pdf-duplicate", [range("1")]),
  pdf("pdf-rotate", [
    range("all"),
    select("angle", "Clockwise rotation", ["90", "180", "270"]),
  ]),
  pdf("pdf-split", [numeric("size", "Pages per output file", 1, 5000, 1, 1)]),
  pdf("pdf-flatten"),
  {
    id: "images-to-pdf",
    input: "files",
    accept: ".png,.jpg,.jpeg,image/png,image/jpeg",
    fields: [select("paper", "Paper", ["Image size", "A4", "Letter"])],
    note: "Add PNG and JPEG images in page order. Each image becomes one page.",
  },
] satisfies Spec[]
