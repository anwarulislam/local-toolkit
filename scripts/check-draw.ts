import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
export async function checkDraw(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    await p.goto(new URL("/tools/random-number/", url).href)
    for (const [label, v] of [
      ["Min", "5"],
      ["Max", "8"],
      ["How many", "4"],
    ])
      await p.getByLabel(label, { exact: true }).fill(v)
    await p
      .getByRole("checkbox", { name: "No duplicates", exact: true })
      .check()
    await p.getByRole("checkbox", { name: "Sort", exact: true }).check()
    await p.getByRole("button", { name: "Generate", exact: true }).click()
    await p.getByText("5, 6, 7, 8", { exact: true }).waitFor()
    const nav = p.getByRole("navigation", { name: "Random generators" })
    await nav.getByRole("link", { name: "Colors" }).click()
    await p.waitForURL("**/tools/random-color/")
    await p
      .locator(".draw-tabs a[aria-current=page]")
      .filter({ hasText: "Colors" })
      .waitFor()
    await p.getByLabel("How many", { exact: true }).fill("3")
    await p.getByRole("button", { name: "Generate", exact: true }).click()
    await p.waitForFunction(
      () => document.querySelectorAll(".draw-swatch").length === 3,
    )
    await nav.getByRole("link", { name: "Names" }).click()
    await p.waitForURL("**/tools/random-name/")
    await p
      .locator(".draw-tabs a[aria-current=page]")
      .filter({ hasText: "Names" })
      .waitFor()
    await p.getByRole("button", { name: "Username", exact: true }).click()
    await p.getByRole("button", { name: "Generate", exact: true }).click()
    assert.match(await p.locator(".draw-names span").first().innerText(), /_/)
    await nav.getByRole("link", { name: "Picker" }).click()
    await p.waitForURL("**/tools/random-picker/")
    await p
      .locator(".draw-tabs a[aria-current=page]")
      .filter({ hasText: "Picker" })
      .waitFor()
    await p.getByLabel("Entries (one per line)").fill("A\nB\nC")
    await p.getByRole("button", { name: "Shuffle all" }).click()
    assert.deepEqual(
      (await p.locator(".draw-result output").innerText()).split("\n").sort(),
      ["A", "B", "C"],
    )
    await nav.getByRole("link", { name: "Dice" }).click()
    await p.waitForURL("**/tools/dice-roller/")
    await p
      .locator(".draw-tabs a[aria-current=page]")
      .filter({ hasText: "Dice" })
      .waitFor()
    await p.getByRole("button", { name: "d20", exact: true }).click()
    await p.getByRole("button", { name: "Roll 2d20" }).click()
    assert.equal(await p.locator(".draw-dice span").count(), 2)
    await p.getByRole("button", { name: "Flip a coin" }).click()
    assert.match(await p.locator(".draw-large").innerText(), /HEADS|TAILS/)
  } finally {
    await p.close()
  }
}
