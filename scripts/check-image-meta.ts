import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
import { inspectPhoto } from "../src/core/engines/image-meta"
import { metaIds } from "../src/core/engines/image-meta-specs"
export async function checkImageMeta(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    for (const [i, id] of metaIds.entries()) {
      await p.goto(new URL("/tools/" + id + "/", url).href)
      await p.getByLabel("Open photos", { exact: true }).setInputFiles({
        name: "tagged.jpg",
        mimeType: "image/jpeg",
        buffer: Buffer.from(
          await Bun.file(
            new URL("../tests/fixtures/tagged-photo.jpg", import.meta.url),
          ).arrayBuffer(),
        ),
      })
      if (i < 2) {
        await p.getByText("Fixture Author", { exact: true }).waitFor()
        await p.getByRole("button", { name: /Technical fields/ }).click()
        await p.getByRole("heading", { name: "Technical fields" }).waitFor()
      }
      const dl = p.waitForEvent("download")
      await p
        .getByRole("button", {
          name: i < 2 ? "Remove metadata & download" : "Download",
          exact: true,
        })
        .click()
      const f = await dl
      assert.equal(f.suggestedFilename(), "tagged-clean.jpg")
      const r = await inspectPhoto(await Bun.file((await f.path())!).bytes())
      assert.equal(r.orientation, 6)
      assert.equal(r.groups["Software & author"], undefined)
    }
  } finally {
    await p.close()
  }
}
