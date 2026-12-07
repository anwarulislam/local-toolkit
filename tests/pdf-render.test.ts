import { test, expect } from "bun:test"
import {
  exportPdfText,
  pdfTextReport,
  pdfSelection,
} from "../src/core/engines/pdf-render"
test("PDF text extraction marks pages and counts only document content", () => {
  const pages = ["Test page 1", "Test page 2", ""]
  expect(
    exportPdfText("pdf-to-text", pages, { breaks: true }, "doc").value,
  ).toBe(
    "--- Page 1 ---\nTest page 1\n\n--- Page 2 ---\nTest page 2\n\n--- Page 3 ---\n",
  )
  expect(pdfTextReport(pages).metrics).toMatchObject({
    Words: 6,
    Pages: 3,
    "Characters (no spaces)": 18,
    "Pages without text": 1,
    Lines: 2,
  })
  expect(pdfSelection("1, 1-2", 2)).toEqual([0, 1])
  expect(pdfSelection("", 2)).toEqual([0, 1])
  expect(() => pdfSelection("3", 2)).toThrow()
})
test("PDF-derived HTML escapes both the filename and every text item", () => {
  const html = String(
    exportPdfText("pdf-to-html", ["<example> & report"], {}, "<title>").value,
  )
  expect(html).toContain("&lt;example&gt; &amp; report")
  expect(html).toContain("&lt;title&gt;")
  expect(html).not.toContain("<example>")
})
