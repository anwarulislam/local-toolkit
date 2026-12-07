import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
export async function checkMatte(browser: Browser, url: URL) {
  const p = await browser.newPage({ viewport: { width: 1360, height: 850 } })
  try {
    await p.goto(new URL("/tools/remove-background/", url).href)
    assert.equal(await p.locator(".bench-inspector").count(), 0)
    const b64 = await p.evaluate(() => {
      const c = document.createElement("canvas")
      c.width = 96
      c.height = 64
      const g = c.getContext("2d")!
      g.fillStyle = "white"
      g.fillRect(0, 0, 96, 64)
      g.fillStyle = "#9c2344"
      g.fillRect(15, 10, 60, 40)
      g.fillStyle = "white"
      g.fillRect(34, 20, 15, 15)
      return c.toDataURL().split(",")[1]
    })
    await p.getByLabel("Open a local file").setInputFiles({
      name: "rings.png",
      mimeType: "image/png",
      buffer: Buffer.from(b64, "base64"),
    })
    await p.getByRole("status").filter({ hasText: "61% removed" }).waitFor()
    await p.getByRole("button", { name: "Everywhere", exact: true }).click()
    await p.getByRole("status").filter({ hasText: "65% removed" }).waitFor()
    await p
      .getByRole("spinbutton", { name: "Edge softness", exact: true })
      .fill("1.5")
    assert.equal(
      await p
        .getByRole("slider", { name: "Edge softness slider" })
        .getAttribute("aria-valuenow"),
      "1.5",
    )
    const dl = p.waitForEvent("download")
    await p.getByRole("button", { name: "Export PNG" }).click()
    assert.equal((await dl).suggestedFilename(), "rings-no-bg.png")
    await p.getByRole("button", { name: "Pick from image" }).click()
    const im = p.getByAltText("Original image")
    await im.click({ position: { x: 1, y: 1 } })
    await p.getByText("Selected colour", { exact: true }).waitFor()
    await p.getByRole("checkbox", { name: "Replace with a colour" }).check()
    await p
      .getByRole("textbox", { name: "New background hex value" })
      .fill("#334455")
    const webp = p.waitForEvent("download")
    await p.getByRole("button", { name: "Export WebP" }).click()
    const f = await webp
    assert.equal(f.suggestedFilename(), "rings-no-bg.webp")
    assert.equal(
      (await Bun.file((await f.path())!).bytes()).slice(8, 12).toString(),
      new Uint8Array([87, 69, 66, 80]).toString(),
    )
  } finally {
    await p.close()
  }
}
