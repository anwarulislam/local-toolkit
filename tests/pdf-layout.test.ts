import { test, expect } from "bun:test"
import { PDFDocument, PDFName, degrees, PDFArray } from "pdf-lib"
import {
  bookletOrder,
  mm,
  visualInsets,
} from "../src/core/engines/pdf-layout-box"
import { runTool } from "../src/core"
test("N-up, booklet and resize create expected page geometry, including blank source pages", async () => {
  const d = await PDFDocument.create()
  for (let i = 0; i < 5; i++) d.addPage(i % 2 ? [300, 200] : [612, 792])
  d.getPage(1).drawText("Page 2")
  d.getPage(2).setRotation(degrees(90))
  const f = new File([new Uint8Array(await d.save())], "mixed.pdf")
  const run = async (id: string, o = {}) =>
    PDFDocument.load(
      await ((await runTool(id, f, o)).value as Blob).arrayBuffer(),
    )
  expect(bookletOrder(5)).toEqual([
    [null, 0],
    [1, null],
    [null, 2],
    [3, 4],
  ])
  const book = await run("pdf-booklet")
  expect(book.getPageCount()).toBe(4)
  expect(book.getPage(0).getSize()).toEqual({ width: 1224, height: 792 })
  const n = await run("pdf-n-up")
  expect(n.getPageCount()).toBe(3)
  expect(n.getPage(0).getWidth()).toBeCloseTo(841.89, 2)
  const four = await run("pdf-n-up", { per: "4", border: true })
  expect(four.getPageCount()).toBe(2)
  expect(four.getPage(0).getWidth()).toBeCloseTo(595.28, 2)
  const sized = await run("pdf-resize", { paper: "Letter", pages: "2" })
  expect(sized.getPage(1).getSize()).toEqual({ width: 792, height: 612 })
  expect(sized.getPage(0).getWidth()).toBe(612)
})
test("crop respects rotated edge order, enlargement moves link rectangles with text", async () => {
  const d = await PDFDocument.create(),
    p = d.addPage([400, 600])
  p.setRotation(degrees(90))
  p.drawText("Text", { x: 55, y: 65 })
  const a = d.context.obj({
    Type: "Annot",
    Subtype: "Link",
    Rect: [50, 60, 100, 80],
  })
  p.node.addAnnot(d.context.register(a))
  const f = new Blob([new Uint8Array(await d.save())])
  const margins = { top: 1, bottom: 3, left: 4, right: 2 }
  expect(visualInsets([1, 2, 3, 4], 90)).toEqual([2, 3, 4, 1])
  const doc = await PDFDocument.load(
      await (
        (
          await runTool("pdf-crop", f, margins)
        ).value as Blob
      ).arrayBuffer(),
    ),
    c = doc.getPage(0).getCropBox()
  expect(c.x).toBeCloseTo(mm, 5)
  expect(c.y).toBeCloseTo(4 * mm, 5)
  const large = await PDFDocument.load(
    await (
      (
        await runTool("pdf-margins", f, margins)
      ).value as Blob
    ).arrayBuffer(),
  )
  const rect = large.getPage(0).node.Annots()!.lookup(0) as typeof a
  const bounds = rect.lookup(PDFName.of("Rect"), PDFArray).asRectangle()
  expect(bounds.x).toBeCloseTo(50 + mm, 5)
  expect(bounds.y).toBeCloseTo(60 + 4 * mm, 5)
  await expect(runTool("pdf-crop", f, { left: 500 })).rejects.toThrow(
    "larger than page 1",
  )
})
