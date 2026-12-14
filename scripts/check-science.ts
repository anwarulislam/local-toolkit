import type { Browser } from "playwright-core"
export async function checkScience(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    const go = (id: string) => p.goto(new URL("/tools/" + id + "/", url).href)
    for (const id of ["scientific-calculator", "scientific-calculator-pro"]) {
      await go(id)
      const e = p.getByLabel("Expression", { exact: true })
      await e.fill("sin(30)+2^3")
      await e.press("Enter")
      await p.locator("output").filter({ hasText: "8.5" }).waitFor()
      await p.getByRole("button", { name: "= 8.5", exact: true }).waitFor()
      if (id.endsWith("pro")) {
        await p.getByRole("button", { name: "Fix", exact: true }).click()
        await p.locator("output").filter({ hasText: "8.5000" }).waitFor()
      }
    }
    await go("unit-converter")
    await p.getByLabel("Value", { exact: true }).fill("2")
    await p
      .locator(".bench-stage strong")
      .filter({ hasText: "6.56167979" })
      .waitFor()
    // A prefix should beat a substring even when the latter appears first.
    const to = p.getByRole("combobox", { name: "To", exact: true })
    await to.click()
    const filter = p.getByLabel("Search To", { exact: true })
    await filter.fill("meter")
    await filter.press("Enter")
    await to.getByText("Meter (m)", { exact: true }).waitFor()
    await p.getByRole("combobox", { name: "Category", exact: true }).click()
    await p.getByLabel("Search Category").fill("temp")
    await p.keyboard.press("Enter")
    await p.getByLabel("Value", { exact: true }).fill("100")
    await p.locator(".bench-stage strong").filter({ hasText: "212" }).waitFor()
  } finally {
    await p.close()
  }
}
