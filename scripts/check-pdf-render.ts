import { PDFDocument, StandardFonts } from "pdf-lib"
import { unzipSync } from "fflate"
import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
export async function checkPdfRender(browser: Browser, url: URL) {
  const pdf = await PDFDocument.create(),
    font = await pdf.embedFont(StandardFonts.Helvetica)
  for (let i = 1; i <= 2; i++)
    pdf
      .addPage([144, 72])
      .drawText("Test page " + i, { font, size: 12, x: 10, y: 30 })
  const fixture = {
      name: "sample.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from(await pdf.save()),
    },
    ctx = await browser.newContext(),
    p = await ctx.newPage()
  const external: string[] = []
  await ctx.route(/^https?:/, (r) => {
    if (new URL(r.request().url()).origin === url.origin) return r.continue()
    external.push(r.request().url())
    return r.abort()
  })
  try {
    const open = async (id: string) => {
      await p.goto(new URL("/tools/" + id + "/", url).href)
      await p.getByLabel("Open a local PDF").setInputFiles(fixture)
    }
    await open("pdf-to-images")
    await p.getByRole("button", { name: "72 DPI", exact: true }).click()
    let dl = p.waitForEvent("download")
    await p.getByRole("button", { name: "Convert 2 pages" }).click()
    const zip = await dl
    assert.equal(zip.suggestedFilename(), "sample-images.zip")
    const entries = unzipSync(await Bun.file((await zip.path())!).bytes())
    assert.deepEqual(Object.keys(entries), [
      "sample-page-1.png",
      "sample-page-2.png",
    ])
    const png = entries["sample-page-2.png"]
    assert.equal(new DataView(png.buffer, png.byteOffset).getUint32(16), 144)
    await p.getByLabel("Pages", { exact: true }).fill("2")
    await p.getByRole("button", { name: "JPEG (smaller)" }).click()
    await p.getByRole("spinbutton", { name: "Quality (%)" }).fill("60")
    dl = p.waitForEvent("download")
    await p.getByRole("button", { name: "Convert 1 page" }).click()
    assert.equal((await dl).suggestedFilename(), "sample-page-2.jpg")
    await open("pdf-to-text")
    const txt = p.getByRole("textbox", { name: "Extracted text" })
    assert.equal(
      await txt.inputValue(),
      "--- Page 1 ---\nTest page 1\n\n--- Page 2 ---\nTest page 2",
    )
    await p.getByRole("checkbox", { name: "Mark page breaks" }).uncheck()
    assert.equal(await txt.inputValue(), "Test page 1\n\nTest page 2")
    await open("pdf-to-html")
    await p
      .frameLocator('iframe[title="HTML preview"]')
      .getByText("Test page 2", { exact: true })
      .waitFor()
    await open("pdf-word-counter")
    assert.equal(
      await p.locator(".pdf-stats [data-slot=card-title]").first().innerText(),
      "6",
    )
    await open("pdf-viewer")
    await p.getByRole("img", { name: "Page 1", exact: true }).waitFor()
    await p.getByLabel("Search in document").fill("page 2")
    await p.getByRole("button", { name: "Find", exact: true }).click()
    const hits = p.getByRole("complementary", { name: "Search results" })
    await hits.getByRole("button", { name: /Page 2/ }).click()
    await hits.getByRole("button", { name: "Close search results" }).click()
    await open("pdf-screenshot")
    const paper = p.getByRole("img", { name: "Page 1", exact: true })
    await paper.waitFor()
    const box = await paper.boundingBox()
    assert.ok(box)
    const origin = { x: box.x + 12, y: box.y + 12 },
      capture = p.waitForEvent("download")
    await p.mouse.move(origin.x, origin.y)
    await p.mouse.down()
    await p.mouse.move(origin.x + 40, origin.y + 25, { steps: 5 })
    await p.mouse.up()
    const crop = await capture
    assert.equal(crop.suggestedFilename(), "sample-p1-capture.png")
    await open("pdf-presentation")
    await p.getByAltText("Slide 1").waitFor()
    await p.keyboard.press("ArrowRight")
    await p.getByAltText("Slide 2").waitFor()
    await p.keyboard.press("f")
    await p.waitForFunction(() => !!document.fullscreenElement)
    await p.keyboard.press("f")
    await p.waitForFunction(() => !document.fullscreenElement)
    assert.deepEqual(external, [])
  } finally {
    await ctx.close()
  }
}
