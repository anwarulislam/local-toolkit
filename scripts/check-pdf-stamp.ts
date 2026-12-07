import assert from "node:assert/strict"
import { PDFDocument } from "pdf-lib"
import type { Browser } from "playwright-core"
import { stampIds } from "../src/core/engines/pdf-stamp-specs"
export async function checkPdfStamp(browser: Browser, url: URL) {
  const p = await browser.newPage(),
    d = await PDFDocument.create()
  d.addPage([612, 792])
  d.addPage([300, 200])
  const buffer = Buffer.from(await d.save())
  try {
    for (const id of stampIds) {
      await p.goto(new URL("/tools/" + id + "/", url).href)
      await p.getByLabel("Open a local PDF").setInputFiles({
        buffer,
        name: "demo.pdf",
        mimeType: "application/pdf",
      })
      await p.getByLabel("Pages", { exact: true }).fill("2-")
      const water = id === "pdf-watermark",
        num = id === "pdf-page-numbers"
      if (water) {
        await p.getByRole("button", { name: "DRAFT", exact: true }).click()
        await p
          .getByRole("spinbutton", { name: "Angle", exact: true })
          .fill("20")
        assert.equal(
          await p.getByLabel("Angle slider").getAttribute("aria-valuenow"),
          "20",
        )
      } else if (num) {
        await p.getByRole("button", { name: "top right", exact: true }).click()
        await p.getByLabel("Start at", { exact: true }).fill("8")
        await p
          .getByLabel("Sample page")
          .getByText("Page 8 of 8", { exact: true })
          .waitFor()
      } else {
        await p
          .getByRole("textbox", { name: "bottom center", exact: true })
          .fill("Local {page}")
        await p
          .getByLabel("Sample page")
          .getByText("Local 1", { exact: true })
          .waitFor()
      }
      const dl = p.waitForEvent("download")
      await p.getByRole("button", { name: /download/i }).click()
      const f = await dl
      assert.equal(
        f.suggestedFilename(),
        "demo-" +
          (water
            ? "watermarked"
            : num
              ? "numbered"
              : id === "pdf-bates"
                ? "bates"
                : "stamped") +
          ".pdf",
      )
      assert.equal(
        (
          await PDFDocument.load(await Bun.file((await f.path())!).bytes())
        ).getPageCount(),
        2,
      )
    }
  } finally {
    await p.close()
  }
}
