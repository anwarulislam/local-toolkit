import { chromium } from "playwright-core"
import assert from "node:assert/strict"
import { startPreview } from "./preview"
const server = await startPreview(0)
const browser = await chromium.launch({
  executablePath: Bun.env.CHROMIUM_PATH || undefined,
  headless: true,
})
try {
  const page = await browser.newPage()
  const failures: string[] = []
  page.on("pageerror", (e) => failures.push(e.message))
  await page.goto(new URL("/tools/json-formatter/", server.url).href)
  await page.getByLabel("Source text").fill('{"number":9007199254740993}')
  await page.getByRole("button", { name: "Run tool" }).click()
  const value = await page.getByTestId("result").innerText({ timeout: 10000 })
  assert.equal(value, '{\n  "number": 9007199254740993\n}')
  const down = page.waitForEvent("download")
  await page.getByRole("button", { name: "Download" }).click()
  const dl = await down
  assert.equal(dl.suggestedFilename(), "result.json")
  assert.equal(await Bun.file((await dl.path())!).text(), value)
  await page.getByLabel("Source text").fill("{oops")
  await page.getByRole("button", { name: "Run tool" }).click()
  assert.match(
    await page.locator("main").getByRole("alert").innerText(),
    /Line 1/,
  )
  assert.equal(
    (await page.goto(new URL("/missing-page/", server.url).href))?.status(),
    404,
  )
  await page.goto(new URL("/tools/image-compress/", server.url).href)
  const fixture = await page.evaluate(() => {
    const c = document.createElement("canvas")
    c.width = 160
    c.height = 80
    const ctx = c.getContext("2d")!
    ctx.fillStyle = "#447722"
    ctx.fillRect(0, 0, 160, 80)
    return c.toDataURL("image/png").split(",")[1]
  })
  await page.getByLabel("Open a local file").setInputFiles({
    name: "sample.png",
    mimeType: "image/png",
    buffer: Buffer.from(fixture, "base64"),
  })
  await page.getByLabel("Output format").selectOption("JPEG")
  await page.getByRole("button", { name: "Run tool" }).click()
  await page.getByLabel("Comparison divider").waitFor()
  const imageDownload = page.waitForEvent("download")
  await page.getByRole("button", { name: "Download" }).click()
  const imageFile = await imageDownload
  const imageBytes = new Uint8Array(
    await Bun.file((await imageFile.path())!).arrayBuffer(),
  )
  assert.deepEqual(imageBytes.slice(0, 3), new Uint8Array([255, 216, 255]))
  assert.equal(imageFile.suggestedFilename(), "result.jpg")
  assert.deepEqual(
    await page
      .getByAltText("Processed result")
      .evaluate(async (img: HTMLImageElement) => {
        await img.decode()
        return [img.naturalWidth, img.naturalHeight]
      }),
    [160, 80],
  )

  assert.deepEqual(failures, [])
  console.info("Browser smoke checks passed")
} finally {
  await browser.close()
  server.stop(true)
}
