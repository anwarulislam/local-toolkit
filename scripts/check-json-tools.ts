import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
export async function checkJsonTools(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    await p.goto(new URL("/tools/json-path/", url).href)
    const matches = p.getByRole("textbox", { name: "Matches", exact: true })
    await p.waitForFunction(() =>
      document
        .querySelector<HTMLTextAreaElement>('textarea[aria-label="Matches"]')
        ?.value.includes("Moby Dick"),
    )
    await p
      .getByRole("textbox", { name: "JSON", exact: true })
      .fill('{"books":[{"id":2},{"id":5}]}')
    await p
      .getByRole("textbox", { name: "JSONPath", exact: true })
      .fill("$.books[?(@.id < 4)].id")
    await p.waitForFunction(() =>
      document
        .querySelector<HTMLTextAreaElement>('textarea[aria-label="Matches"]')
        ?.value.includes("2"),
    )
    assert.deepEqual(JSON.parse(await matches.inputValue()), [2])
    await p.getByRole("combobox", { name: "Operation", exact: true }).click()
    await p.getByRole("option", { name: "Flatten", exact: true }).click()
    await p.getByRole("button", { name: "a_b", exact: true }).click()
    await p.waitForFunction(() =>
      document
        .querySelector<HTMLTextAreaElement>('textarea[aria-label="Result"]')
        ?.value.includes("books[0]_id"),
    )
    await p.getByRole("textbox", { name: "JSON", exact: true }).fill("{")
    await p.getByRole("main").getByRole("alert").waitFor()
  } finally {
    await p.close()
  }
}
