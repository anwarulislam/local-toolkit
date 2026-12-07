import assert from "node:assert/strict"
import type { Browser } from "playwright-core"
import { bgIds } from "../src/core/engines/background-specs"
export async function checkBackgrounds(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    for (const id of bgIds) {
      await p.goto(new URL("/tools/" + id + "/", url).href)
      await p.getByLabel("Width", { exact: true }).fill("192")
      await p.getByLabel("Height", { exact: true }).fill("128")
      await p.getByRole("button", { name: "Palette 1", exact: true }).click()
      const dl = p.waitForEvent("download")
      await p.getByRole("button", { name: "PNG", exact: true }).click()
      const f = await dl,
        v = new DataView(await Bun.file((await f.path())!).arrayBuffer())
      assert.equal(f.suggestedFilename(), "background-192x128.png")
      assert.equal(v.getUint32(16), 192)
      assert.equal(v.getUint32(20), 128)
      if (id === "pattern-generator") {
        const colors = await p
          .getByAltText("Background preview")
          .evaluate(async (el) => {
            const b = await createImageBitmap(el as HTMLImageElement),
              c = new OffscreenCanvas(b.width, b.height),
              g = c.getContext("2d")!
            g.drawImage(b, 0, 0)
            b.close()
            return [
              [24, 24],
              [0, 0],
              [72, 72],
            ].map(([x, y]) => Array.from(g.getImageData(x, y, 1, 1).data))
          })
        assert.deepEqual(colors, [
          [255, 216, 77, 255],
          [77, 111, 255, 255],
          [255, 216, 77, 255],
        ])
      }
    }
  } finally {
    await p.close()
  }
}
