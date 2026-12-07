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
  assert.deepEqual(failures, [])
  console.info("Browser smoke checks passed")
} finally {
  await browser.close()
  server.stop(true)
}
