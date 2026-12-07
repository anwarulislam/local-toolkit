import { test, expect } from "bun:test"
import { findPdfText } from "../src/core/engines/pdf-reader"
test("reader search counts repeated case-insensitive literal matches per page", () => {
  expect(findPdfText(["A.B a.b", "ab", "X a.B!"], "a.b")).toEqual([
    { page: 1, count: 2, snippet: "…A.B a.b…" },
    { page: 3, count: 1, snippet: "…X a.B!…" },
  ])
  expect(findPdfText(["example"], "  ")).toEqual([])
})
