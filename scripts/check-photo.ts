import assert from "node:assert/strict"
import type { Browser } from "playwright-core"
export async function checkPhoto(browser: Browser, url: URL) {
  const p = await browser.newPage({ viewport: { width: 1360, height: 860 } })
  try {
    const data = await p.evaluate(() => {
      const c = document.createElement("canvas")
      c.width = 1200
      c.height = 800
      const x = c.getContext("2d")!
      for (let i = 0; i < 4; i++) {
        x.fillStyle = ["#205b95", "#b9470b", "#207451", "#563788"][i]
        x.fillRect((i % 2) * 600, Math.floor(i / 2) * 400, 600, 400)
      }
      return c.toDataURL().split(",")[1]
    })
    const f = {
      name: "quadrants.png",
      mimeType: "image/png",
      buffer: Buffer.from(data, "base64"),
    }
    const button = (name: string) =>
      p.getByRole("button", { name, exact: true })
    async function open(id: string) {
      await p.goto(new URL("/tools/" + id + "/", url).href)
      await p.getByLabel("Choose photo", { exact: true }).setInputFiles(f)
      await p.locator(".photo-image canvas").waitFor()
    }
    await open("image-crop")
    const box = p.locator(".photo-selection")
    assert.equal(await box.locator("button").count(), 8)
    await button("1:1").click()
    const b = (await box.boundingBox())!
    const mid = b.x + b.width / 2
    await p.mouse.move(mid, b.y + b.height / 2)
    await p.mouse.down()
    await p.mouse.move(mid - (b.width * 135) / 800, b.y + b.height / 2, {
      steps: 8,
    })
    await p.mouse.up()
    await button("Undo").click()
    assert.ok(Math.abs((await box.boundingBox())!.x - b.x) < 1)
    await button("Redo").click()
    await button("200%").click()
    await button("Pan image").click()
    await p.mouse.move(mid, b.y + b.height / 2)
    await p.mouse.down()
    await p.mouse.move(mid + 50, b.y + b.height / 2 + 30)
    await p.mouse.up()
    await button("Fit to screen").click()
    await button("Rotate right 90°").click()
    await button("Undo").click()
    await button("Done").click()
    await button("Export").click()
    const [dl] = await Promise.all([
      p.waitForEvent("download"),
      button("Download").click(),
    ])
    const png = await Bun.file((await dl.path())!).bytes()
    const pixels = await p.evaluate(async (data) => {
      const im = await createImageBitmap(
        await (await fetch("data:image/png;base64," + data)).blob(),
      )
      const c = new OffscreenCanvas(im.width, im.height),
        ctx = c.getContext("2d")!
      ctx.drawImage(im, 0, 0)
      const top = ctx.getImageData(0, 10, im.width, 1).data
      return [
        im.width,
        im.height,
        top.findIndex((v, i) => i % 4 === 0 && v > 120) / 4,
      ]
    }, Buffer.from(png).toString("base64"))
    assert.deepEqual(pixels, [800, 800, 535])
    await button("Crop, rotate & perspective").click()
    await button("Reset").click()
    await box.locator("[data-handle=se]").press("Shift+ArrowLeft")
    assert.equal(await box.locator("output").innerText(), "1190 × 800")
    await button("Rotate right 90°").click()
    assert.equal(await box.locator("output").innerText(), "800 × 1190")
    await button("Flip horizontal").click()
    await button("Done").click()
    await button("Filters").click()
    await button("Noir").click()
    await button("Text").click()
    await button("Add text").click()
    await p
      .getByLabel("Text", { exact: true })
      .filter({ visible: true })
      .and(p.locator("input"))
      .fill("Preview")
    await button("Layers").click()
    await p.getByLabel("Choose layer image").setInputFiles(f)
    await p.getByText("Image layer selected", { exact: true }).waitFor()
    await button("Delete layer").click()
    const [saved] = await Promise.all([
      p.waitForEvent("download"),
      button("Save").click(),
    ])
    const v = new DataView(await Bun.file((await saved.path())!).arrayBuffer())
    assert.deepEqual([v.getUint32(16), v.getUint32(20)], [800, 1190])
    for (const [id, mode] of [
      ["photo-editor", "Adjust"],
      ["image-filters", "Filters"],
      ["add-text-to-image", "Select & move"],
      ["image-rotate", "Crop, rotate & perspective"],
      ["image-flip", "Crop, rotate & perspective"],
    ]) {
      await open(id)
      assert.equal(await button(mode).getAttribute("aria-pressed"), "true")
    }
    await p.setViewportSize({ width: 390, height: 844 })
    await open("image-crop")
    await button("Show tool options").click()
    await button("4:5").click()
    await button("Back to workspace").click()
    assert.equal(await box.locator("output").innerText(), "640 × 800")
    assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth))
  } finally {
    await p.close()
  }
}
