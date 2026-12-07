import { expect, test } from "bun:test"
import { PDFDocument, PDFName, PDFHexString, StandardFonts } from "pdf-lib"
import { runTool } from "../src/core"
import { auditPdf } from "../src/core/engines/pdf-audit"
async function fixture() {
  const d = await PDFDocument.create()
  d.setTitle("Draft only")
  d.setAuthor("Author to remove")
  const f = await d.embedFont(StandardFonts.Courier)
  d.addPage([612, 792]).drawText("Page stays", { font: f })
  d.addPage([300, 200])
  await d.attach(new TextEncoder().encode("File stays"), "note.txt", {
    mimeType: "text/plain",
    description: "Sample",
  })
  const xmp = d.context.stream(new TextEncoder().encode("private XMP label"), {
    Type: "Metadata",
    Subtype: "XML",
  })
  d.catalog.set(PDFName.of("Metadata"), d.context.register(xmp))
  const info = d.context.lookup(d.context.trailerInfo.Info)
  if (info && "set" in info)
    (info as import("pdf-lib").PDFDict).set(
      PDFName.of("CustomTag"),
      PDFHexString.fromText("custom metadata"),
    )
  return new File([Uint8Array.from(await d.save())], "sample.pdf", {
    type: "application/pdf",
  })
}
test("structural audit reports resources, page sizes, stream accounting and attachment bytes", async () => {
  const file = await fixture(),
    a = await auditPdf(file)
  expect(a.fonts[0]).toMatchObject({
    name: "Courier",
    pages: [1],
    embedded: false,
  })
  expect(a.pages[1].orientation).toBe("landscape")
  expect(a.pages[0].paper).toBe("Letter")
  expect(a.groups.reduce((s, [, g]) => s + g.bytes, 0)).toBe(file.size)
  const r = await runTool("pdf-attachments", file, {
    action: "Extract attachment",
    attachment: "note.txt",
  })
  expect(r.filename).toBe("note.txt")
  expect(await (r.value as Blob).text()).toBe("File stays")
})
test("removal clears info/XMP without losing pages or attachments", async () => {
  const file = await fixture(),
    r = await runTool("pdf-remove-metadata", file),
    out = r.value as Blob,
    d = await PDFDocument.load(await out.arrayBuffer(), {
      updateMetadata: false,
    })
  expect(d.context.trailerInfo.Info).toBeUndefined()
  expect(d.catalog.has(PDFName.of("Metadata"))).toBe(false)
  expect(await out.text()).not.toContain("private XMP label")
  const a = await auditPdf(out)
  expect(a.metadata.author).toBe("")
  expect(a.pages).toHaveLength(2)
  expect(a.attachments).toHaveLength(1)
})
test("edits document info and saves it locally", async () => {
  const r = await runTool("pdf-inspector", await fixture(), {
    action: "Save metadata",
    author: "New author",
    title: "New title",
  })
  expect((await auditPdf(r.value as Blob)).metadata).toMatchObject({
    title: "New title",
    author: "New author",
  })
  expect(r.filename).toBe("sample.pdf")
})
