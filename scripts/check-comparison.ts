import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
export async function checkComparison(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    await p.goto(new URL("/tools/json-diff/", url).href)
    await p
      .getByRole("textbox", { name: "Original text" })
      .fill('{"a":2,"old":1}')
    await p
      .getByRole("textbox", { name: "Modified text" })
      .fill('{"a":1,"new":3}')
    await p
      .getByRole("status")
      .filter({ hasText: "2 additions, 2 deletions" })
      .waitFor()
    await p.getByText("Unified", { exact: true }).click()
    await p.getByRole("button", { name: "Swap", exact: true }).click()
    await p.waitForFunction(() =>
      document
        .querySelector(".diff-patch")
        ?.textContent?.includes('-  "new": 3'),
    )
    const dl = p.waitForEvent("download")
    await p.getByRole("button", { name: "Export patch" }).click()
    const f = await dl
    assert.equal(f.suggestedFilename(), "changes.diff")
    assert.match(await Bun.file((await f.path())!).text(), /\+  "old": 1/)
    await p.getByRole("button", { name: "Clear original" }).click()
    await p.getByRole("main").getByRole("alert").waitFor()
  } finally {
    await p.close()
  }
}
