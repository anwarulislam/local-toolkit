import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
export async function checkZones(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    const go = (id: string) => p.goto(new URL("/tools/" + id + "/", url).href)
    for (const id of ["unix-timestamp", "timestamp-converter"]) {
      await go(id)
      await p.getByLabel("Unix timestamp", { exact: true }).fill("0")
      await p
        .getByText("1970-01-01T00:00:00.000Z", { exact: true })
        .first()
        .waitFor()
    }
    for (const id of ["world-clock", "timezone-converter"]) {
      await go(id)
      await p
        .getByLabel("Date & time", { exact: true })
        .fill("2024-07-01T09:00")
      await p
        .getByRole("heading", { name: "Asia/Tokyo", exact: true })
        .waitFor()
      await p.getByRole("button", { name: "Remove Asia/Tokyo" }).click()
      await p
        .getByRole("heading", { name: "Asia/Tokyo", exact: true })
        .waitFor({ state: "detached" })
      await p.getByRole("button", { name: "Add", exact: true }).click()
      await p
        .getByRole("heading", { name: "Australia/Sydney", exact: true })
        .waitFor()
      const trigger = p.getByRole("combobox", {
        name: "Add a time zone",
        exact: true,
      })
      await trigger.press("Enter")
      const search = p.getByLabel("Search Add a time zone")
      await search.fill("zzzzzz")
      await p.getByText("No matching options").waitFor()
      await search.press("Escape")
      await search.waitFor({ state: "hidden" })
      assert.equal(await trigger.innerText(), "Australia/Sydney")
      await trigger.press("n")
      await search.waitFor()
      assert.equal(await search.inputValue(), "n")
      await search.fill("new york")
      await search.press("Enter")
      await search.waitFor({ state: "hidden" })
      assert.equal(await trigger.innerText(), "America/New_York")
      await trigger.click()
      await search.waitFor()
      assert.equal(await search.inputValue(), "")
      assert.ok((await p.getByRole("option").count()) < 50)
      await search.press("Escape")
    }
    await go("cron-helper")
    await p.getByLabel("Cron expression", { exact: true }).fill("*/5 * * * *")
    await p.locator(".bench-stage time").nth(7).waitFor()
    await p.getByRole("button", { name: /Daily at midnight/ }).click()
    await p.waitForFunction(
      () =>
        (document.querySelector(".bench-stage input") as HTMLInputElement)
          ?.value === "@daily",
    )
  } finally {
    await p.close()
  }
}
