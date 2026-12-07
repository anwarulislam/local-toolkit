import { test, expect } from "bun:test"
import { PDFDocument } from "pdf-lib"
import { unzipSync } from "fflate"
import { runTool } from "../src/core"
import { pageList } from "../src/core/engines/pdf"
async function fixture(widths: number[]) {
  const pdf = await PDFDocument.create()
  for (const w of widths) pdf.addPage([w, 200])
  return new Blob([new Uint8Array(await pdf.save())])
}
async function widths(value: string | Blob) {
  expect(value).toBeInstanceOf(Blob)
  return (await PDFDocument.load(await (value as Blob).arrayBuffer()))
    .getPages()
    .map((p) => p.getWidth())
}
test("page selection validates bounds and preserves ranges in either direction", () => {
  expect(pageList("3-1, 2", 3)).toEqual([2, 1, 0, 1])
  expect(() => pageList("1-999999999", 3)).toThrow("outside")
})
test("merge, interleave, extract, reorder and reverse match page identity", async () => {
  const a = await fixture([101, 102, 103]),
    b = await fixture([201, 202])
  expect(await widths((await runTool("pdf-merge", [a, b])).value)).toEqual([
    101, 102, 103, 201, 202,
  ])
  expect(await widths((await runTool("pdf-interleave", [a, b])).value)).toEqual(
    [101, 201, 102, 202, 103],
  )
  for (const [id, pages, expected] of [
    ["pdf-extract", "2-1", [102, 101]],
    ["pdf-reorder", "3,1,2", [103, 101, 102]],
    ["pdf-extract-odd-even", "odd", [101, 103]],
    ["pdf-delete-pages", "1", [102, 103]],
    ["pdf-duplicate", "2", [101, 102, 102, 103]],
  ] as const)
    expect(await widths((await runTool(id, a, { pages })).value)).toEqual([
      ...expected,
    ])
  expect(await widths((await runTool("pdf-reverse", a)).value)).toEqual([
    103, 102, 101,
  ])
  await expect(
    runTool("pdf-delete-pages", a, { pages: "all" }),
  ).rejects.toThrow("one page")
})
test("split produces real PDF files, inspectors read dimensions and rotation persists", async () => {
  const a = await fixture([121, 122, 123])
  expect((await runTool("pdf-page-counter", a)).value).toBe("3")
  expect((await runTool("pdf-version", a)).value).toMatch(/^1\./)
  expect(
    JSON.parse(String((await runTool("pdf-page-dimensions", a)).value))[1]
      .width,
  ).toBe(122)
  const zip = (await runTool("pdf-split", a, { size: 2 })).value as Blob,
    files = unzipSync(new Uint8Array(await zip.arrayBuffer()))
  expect(
    await widths(new Blob([new Uint8Array(files["pages-1-2.pdf"])])),
  ).toEqual([121, 122])
  const rot = (await runTool("pdf-rotate", a, { pages: "2" })).value as Blob
  expect(
    (await PDFDocument.load(await rot.arrayBuffer()))
      .getPages()
      .map((p) => p.getRotation().angle),
  ).toEqual([0, 90, 0])
})
test("flattens a filled form and assembles PNGs into a real PDF", async () => {
  const pdf = await PDFDocument.create(),
    page = pdf.addPage([200, 200]),
    field = pdf.getForm().createTextField("sample")
  field.setText("Visible")
  field.addToPage(page, { x: 10, y: 20, width: 100, height: 30 })
  const flat = (
    await runTool("pdf-flatten", new Blob([new Uint8Array(await pdf.save())]))
  ).value as Blob
  expect(
    (await PDFDocument.load(await flat.arrayBuffer())).getForm().getFields(),
  ).toHaveLength(0)
  const png = new Blob([
    Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+kp1sAAAAASUVORK5CYII=",
      "base64",
    ),
  ])
  expect(
    await widths((await runTool("images-to-pdf", [png, png])).value),
  ).toEqual([1, 1])
})
