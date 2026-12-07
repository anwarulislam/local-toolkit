import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
import { statIds, numeralIds } from "../src/core/engines/number-lab-specs"
export async function checkNumberLab(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    for (const id of [
      ...statIds,
      ...numeralIds,
      "prime-checker",
      "fraction-calculator",
    ]) {
      await p.goto(new URL("/tools/" + id + "/", url).href)
      if (statIds.includes(id)) {
        await p.getByLabel("Numbers", { exact: true }).fill("1 2 3 4 100")
        await p.getByText("P10 1.4 · P90 61.6", { exact: true }).waitFor()
        assert.equal(await p.getByRole("img", { name: /Histogram/ }).count(), 1)
      } else if (id === "roman-numerals") {
        await p.getByLabel("Number (1–3999) or Roman numeral").fill("mcmxciv")
        await p.getByText("1994", { exact: true }).waitFor()
      } else if (id === "number-base-converter") {
        await p.getByLabel("Number", { exact: true }).fill("1024")
        await p.getByText("10000000000", { exact: true }).waitFor()
      } else if (id === "prime-checker") {
        await p.getByLabel("Number", { exact: true }).fill("360")
        await p.getByText("2 × 2 × 2 × 3 × 3 × 5", { exact: true }).waitFor()
      } else if (id === "fraction-calculator") {
        await p.getByLabel("First fraction", { exact: true }).fill("1/3")
        await p.getByText("1", { exact: true }).first().waitFor()
      } else {
        await p.getByLabel("Number", { exact: true }).fill("1001.01")
        await p.getByRole("checkbox", { name: "British “and”" }).check()
        await p
          .getByText(
            id === "amount-in-words"
              ? "One thousand and one dollars and 01/100 (one cent)"
              : "one thousand and one point zero one",
            { exact: true },
          )
          .waitFor()
      }
    }
  } finally {
    await p.close()
  }
}
