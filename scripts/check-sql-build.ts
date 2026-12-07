import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
const expected: Record<string, string> = {
  "csv-to-sql":
    'CREATE TABLE "users" (\n  "id" BIGINT,\n  "name" TEXT,\n  "email" TEXT,\n  "signed_up" DATE,\n  "active" BOOLEAN\n);\n\nINSERT INTO "users" ("id", "name", "email", "signed_up", "active") VALUES\n  (1, \'Ada Lovelace\', \'ada@example.com\', \'2024-03-01\', TRUE),\n  (2, \'Alan Turing\', \'alan@example.com\', \'2024-04-12\', FALSE),\n  (3, \'Grace O\'\'Hopper\', \'grace@example.com\', \'2024-05-20\', TRUE);',
  "json-to-sql":
    'CREATE TABLE "users" (\n  "id" BIGINT,\n  "name" TEXT,\n  "score" NUMERIC\n);\n\nINSERT INTO "users" ("id", "name", "score") VALUES\n  (1, \'Ada Lovelace\', 9.5),\n  (2, \'Alan Turing\', 8);',
  "sql-insert-generator":
    'CREATE TABLE "users" (\n  "id" BIGINT,\n  "name" TEXT,\n  "email" TEXT,\n  "signed_up" DATE,\n  "active" BOOLEAN\n);\n\nINSERT INTO "users" ("id", "name", "email", "signed_up", "active") VALUES\n  (1, \'Ada Lovelace\', \'ada@example.com\', \'2024-03-01\', TRUE),\n  (2, \'Alan Turing\', \'alan@example.com\', \'2024-04-12\', FALSE),\n  (3, \'Grace O\'\'Hopper\', \'grace@example.com\', \'2024-05-20\', TRUE);',
  "sql-in-clause": '"id" IN (\n  1042, 1043, 1050, 1099\n)',
}
export async function checkSqlBuild(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    for (const [id, out] of Object.entries(expected)) {
      await p.goto(new URL("/tools/" + id + "/", url).href)
      await p.waitForFunction(
        (v) =>
          (document.querySelector('[aria-label="SQL"]') as HTMLTextAreaElement)
            ?.value === v,
        out,
      )
      await p.getByRole("combobox", { name: "Dialect" }).click()
      await p.getByRole("option", { name: "SQL Server", exact: true }).click()
      await p.waitForFunction(() =>
        (
          document.querySelector('[aria-label="SQL"]') as HTMLTextAreaElement
        )?.value.includes("["),
      )
      if (id === "json-to-sql") {
        await p.getByLabel("Rows per INSERT", { exact: true }).fill("1")
        await p.waitForFunction(
          () =>
            (
              (
                document.querySelector(
                  '[aria-label="SQL"]',
                ) as HTMLTextAreaElement
              )?.value.match(/INSERT INTO/g) || []
            ).length === 2,
        )
        assert.equal(
          await p.getByLabel("Rows per INSERT", { exact: true }).inputValue(),
          "1",
        )
      }
    }
  } finally {
    await p.close()
  }
}
