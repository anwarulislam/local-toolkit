import assert from "node:assert/strict"
import type { Browser } from "playwright-core"
export async function checkEffects(browser: Browser, base: URL) {
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  try {
    await p.goto(new URL("/tools/duotone-generator/", base).href)
    assert.equal(await p.locator(".bench-inspector").count(), 0)
    const fixture = await p.evaluate(() => {
      const c = document.createElement("canvas")
      c.width = 2
      c.height = 1
      const ctx = c.getContext("2d")!
      ctx.fillStyle = "rgb(35,69,118)"
      ctx.fillRect(0, 0, 2, 1)
      return c.toDataURL().split(",")[1]
    })
    await p.getByLabel("Open a local file").setInputFiles({
      name: "swatch.png",
      mimeType: "image/png",
      buffer: Buffer.from(fixture, "base64"),
    })
    const inspector = p.getByRole("complementary", {
      name: "Duotone Effect options",
    })
    await inspector
      .getByRole("button", { name: "Grayscale", exact: true })
      .click()
    await p
      .getByRole("status")
      .filter({ hasText: "2 × 1 · Grayscale" })
      .waitFor()
    const strength = inspector.getByRole("spinbutton", {
      name: "Strength",
      exact: true,
    })
    await strength.fill("50")
    const thumb = inspector.getByRole("slider", { name: "Strength slider" })
    assert.equal(await thumb.getAttribute("aria-valuenow"), "50")
    await thumb.focus()
    await thumb.press("ArrowRight")
    assert.equal(await strength.inputValue(), "51")
    await strength.fill("100")
    const dl = p.waitForEvent("download")
    await p.getByRole("button", { name: "Export", exact: true }).click()
    const f = await dl
    assert.equal(f.suggestedFilename(), "swatch-grayscale.png")
    assert.deepEqual(
      await p.evaluate(
        async (base64) => {
          const blob = await (
              await fetch("data:image/png;base64," + base64)
            ).blob(),
            bitmap = await createImageBitmap(blob),
            c = new OffscreenCanvas(2, 1),
            ctx = c.getContext("2d")!
          ctx.drawImage(bitmap, 0, 0)
          return [...ctx.getImageData(0, 0, 1, 1).data]
        },
        Buffer.from(await Bun.file((await f.path())!).bytes()).toString(
          "base64",
        ),
      ),
      [64, 64, 64, 255],
    )
    const hold = p.getByRole("button", { name: "Hold for original" })
    await hold.focus()
    await p.keyboard.down("Space")
    await p.getByAltText("Original image").waitFor()
    await p.keyboard.up("Space")
    await p.getByAltText("Effect preview").waitFor()
    await p.getByRole("button", { name: "New image" }).click()
    await p.getByText("Drop an image", { exact: true }).waitFor()
  } finally {
    await p.close()
  }
}
