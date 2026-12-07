import { expect, test } from "bun:test"
import {
  PDFDocument,
  degrees,
  PDFArray,
  PDFRawStream,
  decodePDFRawStream,
} from "pdf-lib"
import { runTool } from "../src/core"
import {
  stampPages,
  stampText,
  uprightBox,
} from "../src/core/engines/pdf-stamp-text"
import { stampIds } from "../src/core/engines/pdf-stamp-specs"
export const stampContents = (doc: PDFDocument, i: number) => {
  const c = doc.getPage(i).node.Contents()
  const streams = c instanceof PDFArray ? c.asArray() : c ? [c] : []
  return streams
    .map((s) => {
      const obj = doc.context.lookup(s)
      return obj instanceof PDFRawStream
        ? new TextDecoder().decode(decodePDFRawStream(obj).decode())
        : ""
    })
    .join("\n")
}
test("stamp ranges, numbering, date tokens and rotated crop boxes", () => {
  expect(stampPages("4-, 2, 2", 5)).toEqual([1, 3, 4])
  expect(stampPages("-2", 5)).toEqual([0, 1])
  expect(
    stampText(
      "{bates}: {page}/{pages} {isodate} {file}",
      { date: "2024-02-29", prefix: "X", digits: 3, start: 8 },
      1,
      2,
      "a.pdf",
      new Date(),
    ),
  ).toBe("X009: 9/9 2024-02-29 a.pdf")
  for (const [i, pt] of [
    [0, [25, 36]],
    [90, [104, 35]],
    [180, [105, 84]],
    [270, [26, 85]],
  ] as const)
    expect(
      uprightBox({ x: 20, y: 30, width: 90, height: 60 }, i).point(5, 6),
    ).toEqual([pt[0], pt[1]])
})
test("all five stamps preserve originals and stamp only selected pages", async () => {
  const d = await PDFDocument.create()
  d.addPage([600, 800])
  d.addPage([600, 800]).setRotation(degrees(90))
  d.setTitle("Keep")
  const f = new File([new Uint8Array(await d.save())], "original.pdf")
  for (const id of stampIds) {
    const r = await runTool(id, f, {
      pages: "2-",
      ...(id !== "pdf-watermark" ? { start: 8 } : {}),
    })
    const doc = await PDFDocument.load(await (r.value as Blob).arrayBuffer())
    expect(doc.getTitle()).toBe("Keep")
    expect(doc.getPageCount()).toBe(2)
    expect(doc.getPage(1).getRotation().angle).toBe(90)
    expect(stampContents(doc, 0)).not.toContain("Tj")
    const stream = stampContents(doc, 1)
    expect(stream).toContain("Tj")
    if (id === "pdf-page-numbers")
      expect(stream).toContain(
        Buffer.from("Page 8 of 8").toString("hex").toUpperCase(),
      )
    if (id === "pdf-bates")
      expect(stream).toContain(
        Buffer.from("DOC-000008").toString("hex").toUpperCase(),
      )
    if (id === "pdf-watermark") expect(stream).toContain(" gs")
  }
  await expect(runTool("pdf-watermark", f, { color: "bad" })).rejects.toThrow(
    "hex",
  )
})
