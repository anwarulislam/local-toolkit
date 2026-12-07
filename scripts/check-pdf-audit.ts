import type { Browser } from "playwright-core"
import { PDFDocument, StandardFonts } from "pdf-lib"
import assert from "node:assert/strict"
export async function checkPdfAudit(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    const d = await PDFDocument.create(),
      f = await d.embedFont(StandardFonts.Helvetica)
    d.setTitle("Review copy")
    d.addPage([612, 792]).drawText("Audit", { font: f })
    await d.attach(new TextEncoder().encode("Local attachment"), "note.txt", {
      mimeType: "text/plain",
    })
    const fixture = {
        name: "sample.pdf",
        mimeType: "application/pdf",
        buffer: Buffer.from(await d.save()),
      },
      open = async (id: string) => {
        await p.goto(new URL("/tools/" + id + "/", url).href)
        await p.getByLabel("Open a local PDF").setInputFiles(fixture)
      }
    await open("pdf-fonts")
    await p.getByRole("cell", { name: "Helvetica", exact: true }).waitFor()
    await p.getByRole("tab", { name: "Attachments (1)" }).click()
    let dl = p.waitForEvent("download")
    await p.getByRole("button", { name: "Save", exact: true }).click()
    const f1 = await dl
    assert.equal(f1.suggestedFilename(), "note.txt")
    assert.equal(await Bun.file((await f1.path())!).text(), "Local attachment")
    await open("pdf-inspector")
    await p.getByLabel("Title", { exact: true }).fill("Edited PDF")
    dl = p.waitForEvent("download")
    await p.getByRole("button", { name: "Save PDF with this metadata" }).click()
    const edited = await PDFDocument.load(
      await Bun.file((await (await dl).path())!).bytes(),
    )
    assert.equal(edited.getTitle(), "Edited PDF")
    await p.getByRole("tab", { name: "Size analysis" }).click()
    await p.getByRole("table", { name: "Largest images" }).waitFor()
    await p.getByRole("tab", { name: "Remove metadata", exact: true }).click()
    dl = p.waitForEvent("download")
    await p.getByRole("button", { name: "Remove all & download" }).click()
    const stripped = await PDFDocument.load(
      await Bun.file((await (await dl).path())!).bytes(),
      { updateMetadata: false },
    )
    assert.equal(stripped.getTitle(), undefined)
    assert.equal(stripped.getPageCount(), 1)
  } finally {
    await p.close()
  }
}
