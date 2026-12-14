import assert from "node:assert/strict"
import type { Browser } from "playwright-core"
export async function checkShortcuts(browser: Browser, base: URL) {
  const p = await browser.newPage({ reducedMotion: "reduce" })
  const errors: string[] = []
  p.on("pageerror", (e) => errors.push(e.message))
  const dialog = (name: string) => p.getByRole("dialog", { name, exact: true })
  const button = (name: string) => p.getByRole("button", { name, exact: true })
  const type = (key: string) => p.keyboard.press(key)
  const close = async () => {
    await type("Escape")
    await p.getByRole("dialog").waitFor({ state: "hidden" })
  }
  try {
    await p.goto(new URL("/", base).href)
    const directory = p.locator("#directory")
    assert.equal(await directory.getByRole("link").count(), 36)
    await directory.getByRole("combobox", { name: "Category" }).click()
    await p.getByLabel("Search Category").fill("data")
    await type("Enter")
    const search = directory.getByRole("searchbox")
    await search.fill("json formater")
    await search.press("Enter")
    await p.waitForURL("**/tools/json-formatter/")
    await button("Run tool").waitFor()
    await button("Keyboard shortcuts").click()
    const help = dialog("Keyboard shortcuts")
    await help.getByRole("combobox").fill("focus input")
    await type("Enter")
    const input = p.getByLabel("Source text")
    await p.waitForFunction(
      () => document.activeElement?.tagName === "TEXTAREA",
    )
    await p.keyboard.type("/?")
    assert.equal(await input.inputValue(), "/?")
    assert.equal(await p.getByRole("dialog").count(), 0)
    await input.fill('{"ok":true}')
    await type("Control+Enter")
    await p.getByTestId("result").waitFor()
    assert.equal(JSON.parse(await p.getByTestId("result").innerText()).ok, true)
    const saved = p.waitForEvent("download")
    await type("Control+s")
    assert.match((await saved).suggestedFilename(), /\.json$/)
    const output = await p.getByTestId("result").innerText()
    await p.evaluate(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: async (text: string) => {
            document.body.dataset.copied = text
          },
        },
      })
    })
    await type("Control+Shift+Enter")
    await p.getByText("Copied", { exact: true }).first().waitFor()
    assert.equal(await p.locator("body").getAttribute("data-copied"), output)
    await button("Use result as input").click()
    assert.equal(await input.inputValue(), output)
    await button("Undo").click()
    assert.equal(await input.inputValue(), '{"ok":true}')
    await button("Clear").click()
    assert.equal(await input.inputValue(), "")
    await button("Undo").click()
    assert.equal(await input.inputValue(), '{"ok":true}')
    await button("Use example").click()
    assert.notEqual(await input.inputValue(), '{"ok":true}')
    await button("Undo").click()
    const local = p.getByLabel("Open a local file")
    const data = {
      name: "source.json",
      mimeType: "application/json",
      buffer: Buffer.from('{"local":1}'),
    }
    for (let i = 0; i < 2; i++) {
      await local.setInputFiles(data)
      await p.getByText(data.name, { exact: true }).waitFor()
      assert.equal(await input.inputValue(), '{"local":1}')
      await button("Undo").click()
      assert.equal(await input.inputValue(), '{"ok":true}')
    }
    await type("Control+Enter")
    await p.getByTestId("result").waitFor()
    await input.blur()
    await type("Alt+s")
    await button("Remove from favorites").waitFor()
    await type("Alt+p")
    assert.ok(
      await p
        .locator(".bench-inspector")
        .evaluate((el) => el === document.activeElement),
    )
    await type("Alt+r")
    const related = dialog("Related tools")
    await p.waitForFunction(() =>
      document.activeElement?.matches('[role="dialog"] [role="combobox"]'),
    )
    for (let i = 0; i < 25; i++) await type("ArrowDown")
    const item = related.getByRole("option").nth(25)
    await item.waitFor()
    assert.equal(await item.getAttribute("aria-selected"), "true")
    await related.getByRole("combobox").fill("csv to json")
    await related
      .getByRole("option", { name: /CSV to JSON/i })
      .first()
      .waitFor()
    await close()
    await type("Alt+o")
    await dialog("Open files").waitFor()
    await type("Control+k")
    assert.equal(await p.getByRole("dialog").count(), 1)
    await close()
    await type("?")
    await help.getByRole("option", { name: /Copy result/ }).waitFor()
    await close()
    await type("/")
    const palette = dialog("Search Local Toolkit")
    await palette.waitFor()
    assert.ok((await palette.getByRole("option").count()) < 60)
    await palette.getByRole("combobox").fill("reszie image")
    await type("Enter")
    await p.waitForURL("**/tools/image-resize/")
    await p.goto(new URL("/settings/", base).href)
    await p.getByRole("switch", { name: "Single-key shortcuts" }).uncheck()
    await p.reload()
    await p.waitForFunction(
      () =>
        document
          .querySelector('[aria-label="Single-key shortcuts"][role=switch]')
          ?.getAttribute("aria-checked") === "false",
    )
    await type("/")
    assert.equal(await p.getByRole("dialog").count(), 0)
    await type("Meta+k")
    await palette.waitFor()
    await close()
    await p.setViewportSize({ width: 375, height: 812 })
    await p.goto(new URL("/tools/sql-formatter/", base).href)
    await button("Show tool options").click()
    const sheet = dialog("SQL options")
    await sheet.getByRole("combobox", { name: "Dialect" }).click()
    const filter = p.getByLabel("Search Dialect")
    await filter.fill("postgre")
    await filter.press("Escape")
    await filter.waitFor({ state: "hidden" })
    assert.ok(await sheet.isVisible())
    await close()
    await button("Search tools").click()
    await palette.waitFor()
    assert.deepEqual(errors, [])
  } finally {
    await p.close()
  }
}
