import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
export async function checkQr(browser: Browser, url: URL) {
  const p = await browser.newPage({ viewport: { width: 1400, height: 850 } })
  try {
    await p.goto(new URL("/tools/wifi-qr/", url).href)
    await p
      .getByRole("textbox", { name: "Network name (SSID)" })
      .fill("Local Wi-Fi")
    await p.getByRole("checkbox", { name: "Round dots" }).check()
    await p.getByRole("spinbutton", { name: "Quiet zone" }).fill("5")
    assert.equal(
      await p
        .getByRole("slider", { name: "Quiet zone slider" })
        .getAttribute("aria-valuenow"),
      "5",
    )
    let dl = p.waitForEvent("download")
    await p.getByRole("button", { name: "PNG", exact: true }).click()
    const qr = await dl
    assert.equal(qr.suggestedFilename(), "qr-code.png")
    const buffer = Buffer.from(await Bun.file((await qr.path())!).bytes())
    await p.goto(new URL("/tools/qr-scanner/", url).href)
    await p
      .getByLabel("Open QR images")
      .setInputFiles({ name: "roundtrip.png", mimeType: "image/png", buffer })
    await p
      .getByText("WIFI:T:WPA;S:Local Wi-Fi;P:;;", { exact: true })
      .waitFor()
    await p.getByRole("button", { name: "Use camera" }).click()
    await p.getByRole("main").getByRole("alert").waitFor()
    await p.goto(new URL("/tools/ean-barcode/", url).href)
    await p.getByAltText("Barcode preview").waitFor()
    await p.getByRole("textbox", { name: "Value", exact: true }).fill("123")
    await p.getByRole("main").getByRole("alert").waitFor()
    await p.getByRole("button", { name: "UPC-A", exact: true }).click()
    dl = p.waitForEvent("download")
    await p.getByRole("button", { name: "SVG", exact: true }).click()
    const svg = await dl
    assert.equal(svg.suggestedFilename(), "barcode-upca.svg")
    assert.match(await Bun.file((await svg.path())!).text(), /<svg/)
  } finally {
    await p.close()
  }
}
