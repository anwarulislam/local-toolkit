import { liveIds } from "../src/core/manifest"
import { collections } from "../src/catalog"
import { chromium } from "playwright-core"
import assert from "node:assert/strict"
import { startPreview } from "./preview"
const server = await startPreview(0)
const browser = await chromium.launch({
  executablePath: Bun.env.CHROMIUM_PATH || undefined,
  headless: true,
})
try {
  const routes = [
    "/",
    ...liveIds.map((id) => "/tools/" + id + "/"),
    ...collections.map((c) => "/" + c.id + "/"),
    "/settings/",
    "/favorites/",
    "/recent/",
    "/privacy/",
    "/sdk/index.js",
  ]
  for (const path of routes) {
    const response = await fetch(new URL(path, server.url), { method: "HEAD" })
    assert.equal(response.status, 200, path)
  }
  const page = await browser.newPage()
  const external: string[] = []
  await page.context().route(/^https?:/, (route) => {
    const url = new URL(route.request().url())
    if (url.origin === server.url.origin) return route.continue()
    external.push(url.host)
    return route.abort()
  })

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

  await page.getByRole("button", { name: "Add to favorites" }).click()
  await page.goto(new URL("/favorites/", server.url).href)
  await page
    .locator("main")
    .getByRole("link", { name: /Image Compressor/ })
    .waitFor()
  await page.goto(new URL("/recent/", server.url).href)
  await page
    .locator("main")
    .getByRole("link", { name: /Image Compressor/ })
    .waitFor()
  await page.keyboard.press("Control+k")
  await page
    .getByPlaceholder("Search tools and collections")
    .fill("json formatter")
  await page.keyboard.press("Enter")
  await page.waitForURL("**/tools/json-formatter/")
  await page.goto(new URL("/settings/", server.url).href)
  await page.getByLabel("Appearance").selectOption("dark")
  await page.waitForFunction(() =>
    document.documentElement.classList.contains("dark"),
  )
  await page.getByRole("button", { name: "Erase local data" }).click()
  await page.getByRole("button", { name: "Erase everything" }).click()
  await page.goto(new URL("/favorites/", server.url).href)
  await page.getByRole("heading", { name: "No favorites yet" }).waitFor()
  const moduleResults = await page.evaluate(async () => {
    const path = "/sdk/index.js"
    const sdk: typeof import("../src/core") = await import(path)
    return [
      sdk.liveIds.length,
      (await sdk.runTool("word-counter", "a b c")).value,
      (await sdk.runTool("contrast-checker")).value,
    ]
  })
  assert.deepEqual(moduleResults, [
    (await import("../src/core")).liveIds.length,
    "3",
    "21.00:1",
  ])
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(server.url.href)
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  )

  await page.getByLabel("Choose local files").setInputFiles({
    name: "roundtrip.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"handoff":true}'),
  })
  await page.getByRole("button", { name: "Open tool", exact: true }).click()
  await page.waitForURL("**/tools/json-formatter/")
  await page.waitForFunction(() =>
    document.querySelector("textarea")?.value.includes("handoff"),
  )
  await page.getByRole("button", { name: "Run tool" }).click()
  assert.equal(
    JSON.parse(await page.getByTestId("result").innerText()).handoff,
    true,
  )
  await page.goto(new URL("/tools/tone-generator/", server.url).href)
  await page.getByRole("button", { name: "Show tool options" }).click()
  await page.getByLabel("Duration (seconds)").fill("1")
  await page.getByRole("button", { name: "Close", exact: true }).click()
  await page.getByRole("button", { name: "Run tool" }).click()
  await page.waitForFunction(
    () => document.querySelector("audio")?.duration === 1,
  )
  assert.deepEqual(external, [])
  assert.deepEqual(failures, [])
  console.info(
    "Browser smoke checks passed for " +
      routes.length +
      " exported routes and assets",
  )
} finally {
  await browser.close()
  server.stop(true)
}
