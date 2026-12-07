import assert from "node:assert/strict"
import type { Browser } from "playwright-core"
export async function checkWorksheets(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    await p.goto(new URL("/tools/electricity-cost-calculator/", url).href)
    const hours = p.getByRole("spinbutton", {
      name: "Use per day",
      exact: true,
    })
    await hours.fill("10")
    const result = p.locator(".worksheet-primary [data-slot=card-title]")
    assert.equal(await result.innerText(), "0.42")
    const slider = p.getByRole("slider", { name: "Use per day slider" })
    await slider.focus()
    await slider.press("End")
    assert.equal(await hours.inputValue(), "24")
    assert.equal(await result.innerText(), "1.01")
    await hours.fill("25")
    await p.getByRole("main").getByRole("alert").waitFor()
    await hours.fill("0")
    assert.equal(await result.innerText(), "0.00")
    await p.setViewportSize({ width: 390, height: 844 })
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    )
  } finally {
    await p.close()
  }
}
