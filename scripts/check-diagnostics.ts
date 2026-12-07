import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
export async function checkDiagnostics(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    await p.context().grantPermissions(["clipboard-read", "clipboard-write"])
    await p.goto(new URL("/tools/browser-info/", url).href)
    await p.getByText("Compression Streams", { exact: true }).waitFor()
    await p.getByRole("button", { name: "Copy report" }).click()
    assert.match(
      await p.evaluate(() => navigator.clipboard.readText()),
      /WebAssembly: Yes/,
    )
    await p.goto(new URL("/tools/user-agent/", url).href)
    const ua = p.getByRole("textbox", { name: "User-Agent string" })
    await ua.fill(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1",
    )
    await p.locator("main").getByText("Safari 16.0", { exact: true }).waitFor()
    await p
      .getByRole("button", { name: "Use this browser’s User-Agent" })
      .click()
    assert.equal(
      await ua.inputValue(),
      await p.evaluate(() => navigator.userAgent),
    )
    await p.goto(new URL("/tools/keyboard-tester/", url).href)
    await p.getByText("Press a key", { exact: true }).waitFor()
    await p.keyboard.press("Shift+K")
    await p
      .getByRole("table", { name: "Key log" })
      .getByRole("cell", { name: "KeyK", exact: true })
      .waitFor()
    await p.keyboard.press("ArrowDown")
    await p
      .getByRole("status")
      .filter({ hasText: /event.code = "ArrowDown"/ })
      .waitFor()
  } finally {
    await p.close()
  }
}
