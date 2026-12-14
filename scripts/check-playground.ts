import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
export async function checkPlayground(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    for (const [id, lang] of [
      ["html-playground", "HTML"],
      ["css-playground", "CSS"],
      ["javascript-playground", "JavaScript"],
    ]) {
      await p.goto(new URL("/tools/" + id + "/", url).href)
      await p.getByRole("textbox", { name: lang + " code" }).waitFor()
      const f = p.frameLocator('iframe[title="Playground preview"]')
      await f.getByRole("button", { name: "Click me" }).click()
      await p.getByRole("log").getByText("Clicks: 1").waitFor()
      await p.getByRole("button", { name: "Clear", exact: true }).click()
      await p.getByText("console.log output appears here").waitFor()
      await p.getByRole("checkbox", { name: "Auto-run" }).click()
      await p.getByRole("button", { name: "JavaScript", exact: true }).click()
      const editor = p.getByRole("textbox", { name: "JavaScript code" })
      await editor.fill('console.log("local sample", 42)')
      const before = await editor.innerText()
      if (lang === "HTML")
        await p.getByRole("button", { name: "Run", exact: true }).click()
      else await editor.press(lang === "CSS" ? "Control+Enter" : "Meta+Enter")
      await p.getByRole("log").getByText("local sample 42").waitFor()
      assert.equal(await editor.innerText(), before)
      assert.equal(
        await p.locator("iframe").getAttribute("sandbox"),
        "allow-scripts",
      )
      await p.getByRole("button", { name: "Reset", exact: true }).click()
      await f.getByRole("button", { name: "Click me" }).waitFor()
    }
  } finally {
    await p.close()
  }
}
