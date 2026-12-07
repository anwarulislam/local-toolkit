import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
export async function checkMock(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    for (const id of ["mock-json", "mock-csv", "mock-data-generator"]) {
      await p.goto(new URL("/tools/" + id + "/", url).href)
      await p.getByLabel("Custom count", { exact: true }).fill("10")
      await p.getByRole("button", { name: "Add field", exact: true }).click()
      await p.getByLabel("Field 7 name", { exact: true }).fill("word")
      await p.getByRole("columnheader", { name: "word", exact: true }).waitFor()
      const fmt =
        id === "mock-json" ? "JSON" : id === "mock-csv" ? "CSV" : "SQL"
      await p.getByRole("button", { name: fmt, exact: true }).click()
      const pending = p.waitForEvent("download")
      await p
        .getByRole("button", { name: "Download ." + fmt.toLowerCase() })
        .click()
      const dl = await pending,
        s = await Bun.file((await dl.path())!).text()
      if (fmt === "JSON") {
        const rows = JSON.parse(s)
        assert.equal(rows.length, 10)
        assert.ok(rows[0].word)
      } else
        assert.ok(
          s.includes(
            fmt === "CSV"
              ? "id,name,email,age,plan,createdAt,word"
              : 'INSERT INTO "users"',
          ),
        )
    }
  } finally {
    await p.close()
  }
}
