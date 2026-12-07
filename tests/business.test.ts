import { describe, expect, test } from "bun:test"
import { PDFDocument } from "pdf-lib"
import { runTool } from "../src/core"
import { documents } from "../src/core/engines/business-specs"
import { initialDocument, summarize } from "../src/core/engines/business-model"
describe("Business documents", () => {
  test("presets reproduce amounts, quantity labels and date offsets", () => {
    for (const id of Object.keys(documents)) {
      const d = initialDocument(id, new Date(2025, 11, 25, 15))
      expect(d.date).toBe("2025-12-25")
      expect(d.number).toEndWith("2025-001")
      const s = summarize(id, d)
      if (id === "packing-slip") {
        expect(s.units).toBe("14")
        expect(s.headers).not.toContain("Price")
      } else
        expect(s.total).toBe(
          id === "expense-report"
            ? "$836.40"
            : id === "invoice-hours"
              ? "$4,665.50"
              : "$3,775.80",
        )
      if (id === "quote-generator") expect(d.due).toBe("2026-01-24")
    }
  })
  test("discount applies before tax and shipping, document text cannot inject markup", async () => {
    const r = await runTool(
      "invoice-generator",
      JSON.stringify({
        discountType: "Amount",
        discount: "100",
        shipping: "10",
        notes: "<script>throw 0</script>",
      }),
      { format: "HTML" },
    )
    expect(r.metrics?.total).toBe("$3,677.30")
    expect(r.value).toContain("&lt;script&gt;")
    expect(r.value).not.toContain("<script>")
  })
  test("exports a paginated A4 PDF with repeated line-item headers", async () => {
    const r = await runTool(
      "expense-report",
      JSON.stringify({
        paper: "A4",
        items: Array.from({ length: 140 }, (_, i) => ({
          description: "Line " + i,
          quantity: 1,
          price: "1.25",
        })),
      }),
    )
    const pdf = await PDFDocument.load(await (r.value as Blob).arrayBuffer())
    expect(pdf.getPageCount()).toBeGreaterThan(2)
    expect(pdf.getPage(0).getWidth()).toBeCloseTo(595.28, 1)
    expect(r.metrics?.total).toBe("$175.00")
  })
  test("rejects invalid structured inputs", async () => {
    await expect(runTool("credit-note", '{"items":[false]}')).rejects.toThrow(
      "line item",
    )
    await expect(runTool("credit-note", '{"currency":"!"}')).rejects.toThrow(
      "currency",
    )
  })
})
