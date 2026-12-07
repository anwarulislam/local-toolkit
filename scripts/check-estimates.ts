import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
export async function checkEstimates(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    const go = (id: string) => p.goto(new URL("/tools/" + id + "/", url).href)
    for (const id of [
      "loan-calculator",
      "mortgage-calculator",
      "emi-calculator",
    ]) {
      await go(id)
      await p.getByText("318,861.22", { exact: true }).first().waitFor()
      await p.getByLabel("Extra monthly payment", { exact: true }).fill("100")
      await p.getByText("Interest saved", { exact: true }).waitFor()
      if (id === "emi-calculator") {
        const dl = p.waitForEvent("download")
        await p.getByRole("button", { name: "CSV", exact: true }).click()
        assert.match(
          await Bun.file((await (await dl).path())!).text(),
          /^Month,Payment,Principal,Interest,Balance/,
        )
      }
    }
    await go("compound-interest")
    await p.getByText("144,572.72", { exact: true }).first().waitFor()
    await go("bmi-calculator")
    await p.getByText("22.9", { exact: true }).waitFor()
    await go("calorie-calculator")
    await p.getByText("1,910", { exact: true }).waitFor()
  } finally {
    await p.close()
  }
}
