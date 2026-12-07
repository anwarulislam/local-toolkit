import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
export async function checkFrames(browser: Browser, url: URL) {
  const p = await browser.newPage({ viewport: { width: 1400, height: 850 } })
  try {
    const fixture = await p.evaluate(() => {
      const c = document.createElement("canvas")
      c.width = 160
      c.height = 100
      const g = c.getContext("2d")!
      g.fillStyle = "orange"
      g.fillRect(0, 0, 160, 100)
      return c.toDataURL().split(",")[1]
    })
    for (const [id, w, h] of [
      ["browser-mockup", 189, 157],
      ["macos-window-frame", 189, 151],
      ["windows-window-frame", 189, 153],
      ["phone-mockup", 212, 152],
      ["laptop-mockup", 243, 173],
    ] as const) {
      await p.goto(new URL("/tools/" + id + "/", url).href)
      await p.getByLabel("Open a local file").setInputFiles({
        name: "sample.png",
        mimeType: "image/png",
        buffer: Buffer.from(fixture, "base64"),
      })
      await p.getByAltText("Screenshot preview").waitFor()
      await p.waitForFunction(
        ([w, h]) => {
          const i = document.querySelector<HTMLImageElement>(".studio-preview")
          return i?.naturalWidth === w && i.naturalHeight === h
        },
        [w, h],
      )
      if (id === "browser-mockup") {
        await p
          .getByRole("textbox", { name: "Address bar", exact: true })
          .fill("local.example")
        await p
          .getByRole("spinbutton", { name: "Tilt vertical (°)", exact: true })
          .fill("20")
        const dl = p.waitForEvent("download")
        await p.getByRole("button", { name: "Export screenshot" }).click()
        await p
          .getByRole("dialog")
          .getByRole("button", { name: "Download", exact: true })
          .click()
        assert.equal((await dl).suggestedFilename(), "sample-framed.png")
      }
    }
  } finally {
    await p.close()
  }
}
