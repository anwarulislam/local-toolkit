import assert from "node:assert/strict"
import type { Browser } from "playwright-core"
import { styleSpecs } from "../src/core/engines/style-specs"
export async function checkStyles(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    for (const spec of styleSpecs) {
      await p.goto(new URL("/tools/" + spec.id + "/", url).href)
      const css = p.getByLabel("CSS output"),
        initial = await css.innerText(),
        f = spec.fields.find((f) => f.type === "number")!
      await p
        .getByLabel(f.label, { exact: true })
        .fill(String(Number(f.initial) + 1))
      await p.waitForFunction(
        (t) =>
          document.querySelector('[aria-label="CSS output"]')?.textContent !==
          t,
        initial,
      )
      assert.notEqual(await css.innerText(), initial)
      await p.getByRole("button", { name: "Reset", exact: true }).click()
      assert.equal(await css.innerText(), initial)
      assert.ok(
        await p.getByRole("complementary", { name: /options/ }).isVisible(),
      )
    }
  } finally {
    await p.close()
  }
}
