import { PDFDocument } from "pdf-lib"
import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
import { layoutIds } from "../src/core/engines/pdf-layout-specs"
export async function checkPdfLayout(browser: Browser, url: URL) {
  const p = await browser.newPage(),
    d = await PDFDocument.create()
  for (let i = 0; i < 5; i++)
    d.addPage([612, 792]).drawText("Page " + (i + 1), {
      x: 50,
      y: 100,
      size: 24,
    })
  const buffer = Buffer.from(await d.save())
  try {
    for (const id of layoutIds) {
      await p.goto(new URL("/tools/" + id + "/", url).href)
      await p.getByLabel("Open a local PDF").setInputFiles({
        buffer,
        name: "source.pdf",
        mimeType: "application/pdf",
      })
      if (id === "pdf-crop") {
        await p.getByRole("button", { name: "Detect white margins" }).click()
        await p.waitForFunction(
          () =>
            Number(
              (document.querySelector("input[type=number]") as HTMLInputElement)
                ?.value,
            ) > 100,
        )
      }
      if (id === "pdf-n-up")
        await p.getByRole("button", { name: "4", exact: true }).click()
      if (id === "pdf-resize") {
        await p.getByRole("combobox", { name: "Paper" }).click()
        await p.getByRole("option", { name: "Letter", exact: true }).click()
      }
      await p.getByAltText("Preview of page 1", { exact: true }).waitFor()
      const dl = p.waitForEvent("download")
      await p.getByRole("button", { name: "Download PDF", exact: true }).click()
      const f = await dl,
        doc = await PDFDocument.load(await Bun.file((await f.path())!).bytes())
      assert.equal(
        doc.getPageCount(),
        id === "pdf-booklet" ? 4 : id === "pdf-n-up" ? 2 : 5,
      )
      if (id === "pdf-crop") assert.ok(doc.getPage(0).getCropBox().width < 150)
      if (id === "pdf-resize") assert.equal(doc.getPage(0).getWidth(), 612)
    }
  } finally {
    await p.close()
  }
}
