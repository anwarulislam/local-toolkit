import type { Browser } from "playwright-core"
import { unzipSync } from "fflate"
import assert from "node:assert/strict"
function png(bytes: Uint8Array, n: number) {
  const buf = Buffer.from(bytes)
  assert.equal(buf.readUInt32BE(16), n)
  assert.equal(buf.readUInt32BE(20), n)
}
function ico(bytes: Uint8Array, expected: number[]) {
  const buf = Buffer.from(bytes)
  assert.equal(buf.readUInt16LE(2), 1)
  assert.equal(buf.readUInt16LE(4), expected.length)
  expected.forEach((n, i) => {
    let a = 6 + 16 * i
    assert.equal(buf[a] || 256, n)
    png(buf.subarray(buf.readUInt32LE(a + 12)), n)
  })
}
export async function checkIconKit(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    for (const id of [
      "text-favicon",
      "favicon-generator",
      "image-to-ico",
      "app-icon-generator",
    ]) {
      await p.goto(new URL("/tools/" + id + "/", url).href)
      if (id === "text-favicon")
        await p.getByLabel("Text", { exact: true }).fill("🌿")
      else if (id === "app-icon-generator")
        await p
          .getByLabel("Choose icon image", { exact: true })
          .setInputFiles("tests/fixtures/tagged-photo.jpg")
      else
        await p.getByLabel("Choose icon image", { exact: true }).setInputFiles({
          name: "logo.svg",
          mimeType: "image/svg+xml",
          buffer: Buffer.from(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><rect width="60" height="60" fill="red"/></svg>',
          ),
        })
      if (id === "image-to-ico")
        await p.getByRole("checkbox", { name: "256px" }).click()
      const btn = p.getByRole("button", { name: /^Download (ZIP|\.ico)/ })
      const [dl] = await Promise.all([p.waitForEvent("download"), btn.click()])
      const bytes = await Bun.file((await dl.path())!).bytes()
      if (id === "image-to-ico") ico(bytes, [16, 32, 48, 256])
      else {
        const z = unzipSync(bytes)
        if (id === "app-icon-generator") {
          png(z["ios/AppIcon-1024.png"], 1024)
          png(z["android/mipmap-xxxhdpi/ic_launcher.png"], 192)
        } else {
          ico(z["favicon.ico"], [16, 32, 48])
          for (const f of JSON.parse(
            new TextDecoder().decode(z["site.webmanifest"]),
          ).icons)
            png(z[f.src.slice(1)], parseInt(f.sizes))
        }
      }
    }
  } finally {
    await p.close()
  }
}
