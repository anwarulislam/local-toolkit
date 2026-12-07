import { unzipSync } from "fflate"
import assert from "node:assert/strict"
import type { Browser } from "playwright-core"
export async function checkTransform(browser: Browser, url: URL) {
  const p = await browser.newPage({ viewport: { width: 1360, height: 840 } })
  try {
    const data = await p.evaluate(() => {
        const c = document.createElement("canvas")
        c.width = 160
        c.height = 100
        const x = c.getContext("2d")!
        x.fillStyle = "purple"
        x.fillRect(0, 0, 160, 100)
        x.fillStyle = "orange"
        x.fillRect(0, 0, 40, 100)
        return c.toDataURL().split(",")[1]
      }),
      f = {
        name: "test.png",
        mimeType: "image/png",
        buffer: Buffer.from(data, "base64"),
      }
    for (const [id, w, h] of [
      ["image-transform", 160, 100],
      ["batch-rotate", 160, 100],
      ["batch-crop", 100, 100],
      ["image-border", 196, 136],
      ["circle-crop", 100, 100],
      ["rounded-corners", 160, 100],
    ] as const) {
      await p.goto(new URL("/tools/" + id + "/", url).href)
      await p.getByLabel("Open local images").setInputFiles([f, f])
      await p.waitForFunction(
        ([w, h]) => {
          const im = document.querySelector<HTMLImageElement>(
            'img[alt="Transform preview"]',
          )
          return im?.naturalWidth === w && im?.naturalHeight === h
        },
        [w, h],
      )
      if (id === "image-transform") {
        await p
          .getByRole("button", { name: "Rotate right", exact: true })
          .click()
        await p.getByRole("button", { name: "4:3", exact: true }).click()
        const dl = p.waitForEvent("download")
        await p
          .getByRole("button", { name: "Export 2 (ZIP)", exact: true })
          .click()
        const file = await dl
        assert.equal(file.suggestedFilename(), "images-2.zip")
        const z = unzipSync(await Bun.file((await file.path())!).bytes())
        assert.deepEqual(Object.keys(z), [
          "test-edited.png",
          "test-edited (2).png",
        ])
        const bytes = z["test-edited.png"],
          v = new DataView(bytes.buffer, bytes.byteOffset)
        assert.equal(v.getUint32(16), 100)
        assert.equal(v.getUint32(20), 75)
      }
      if (id === "circle-crop") {
        const pixel = await p
          .getByAltText("Transform preview")
          .evaluate((img) => {
            const c = document.createElement("canvas"),
              x = c.getContext("2d")!
            x.drawImage(img as HTMLImageElement, 0, 0)
            return x.getImageData(0, 0, 1, 1).data[3]
          })
        assert.equal(pixel, 0)
      }
    }
  } finally {
    await p.close()
  }
}
