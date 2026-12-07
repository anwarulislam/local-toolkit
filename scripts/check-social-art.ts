import assert from "node:assert/strict"
import type { Browser } from "playwright-core"
export async function checkSocialArt(browser: Browser, url: URL) {
  const ctx = await browser.newContext({
      viewport: { width: 1360, height: 850 },
    }),
    p = await ctx.newPage(),
    external: string[] = []
  await ctx.route(/^https?:/, (r) => {
    if (new URL(r.request().url()).origin === url.origin) return r.continue()
    external.push(r.request().url())
    return r.abort()
  })
  try {
    await p.goto(new URL("/tools/profile-picture-maker/", url).href)
    const photo = p.getByAltText("Social image preview")
    await photo.waitFor()
    assert.equal(
      await p.getByRole("button", { name: "JPG", exact: true }).isDisabled(),
      true,
    )
    const sample = await p.evaluate(async () => {
      const img = document.querySelector<HTMLImageElement>(
        'img[alt="Social image preview"]',
      )!
      await img.decode()
      const canvas = document.createElement("canvas")
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const c = canvas.getContext("2d")!
      c.drawImage(img, 0, 0)
      const a = c.getImageData(0, 0, 1, 1).data[3]
      canvas.width = 20
      canvas.height = 10
      c.fillStyle = "red"
      c.fillRect(0, 0, 20, 10)
      return {
        a,
        width: img.naturalWidth,
        fixture: canvas.toDataURL().split(",")[1],
      }
    })
    assert.equal(sample.a, 0)
    assert.equal(sample.width, 800)
    await p.getByLabel("Photo file").setInputFiles({
      name: "photo.png",
      mimeType: "image/png",
      buffer: Buffer.from(sample.fixture, "base64"),
    })
    const zoom = p.getByRole("spinbutton", { name: "Zoom", exact: true })
    await zoom.fill("125")
    assert.equal(
      await p
        .getByRole("slider", { name: "Zoom slider" })
        .getAttribute("aria-valuenow"),
      "125",
    )
    await p
      .getByRole("checkbox", {
        name: "Round (circle crop, transparent PNG)",
        exact: true,
      })
      .uncheck()
    await p.getByLabel("Platform size").click()
    await p.getByRole("option", { name: /YouTube channel banner/ }).click()
    await p.getByLabel("Safe area guide").waitFor()
    await p.getByRole("checkbox", { name: "Show safe area" }).uncheck()
    assert.equal(await p.getByLabel("Safe area guide").count(), 0)
    const dl = p.waitForEvent("download")
    await p.getByRole("button", { name: "JPG", exact: true }).click()
    const file = await dl
    assert.equal(file.suggestedFilename(), "youtube-banner-2560x1440.jpg")
    assert.deepEqual(
      Array.from((await Bun.file((await file.path())!).bytes()).slice(0, 2)),
      [255, 216],
    )
    await p.getByRole("button", { name: "Remove", exact: true }).click()
    assert.equal(await zoom.count(), 0)
    const results = await p.evaluate(async () => {
      const src = "/sdk/index.js"
      const { runTool } = await import(src)
      const modes = [
        "Solid",
        "Linear gradient",
        "Radial gradient",
        "Mesh gradient",
        "Noise / grain",
        "Dots",
        "Grid",
        "Stripes",
        "Diagonal lines",
        "Checkerboard",
        "Waves",
        "Zigzag",
        "Triangles",
        "Circles",
      ]
      const hashes = []
      for (const background of modes) {
        const r = await runTool("social-image-resizer", "", {
          preset: "profile",
          background,
        })
        const bytes = await r.value.arrayBuffer()
        hashes.push(
          Array.from(
            new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
          ).join(","),
        )
      }
      return hashes
    })
    assert.equal(new Set(results).size, 14)
    assert.deepEqual(external, [])
  } finally {
    await ctx.close()
  }
}
