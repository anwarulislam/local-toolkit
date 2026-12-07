import { test, expect } from "bun:test"
import { runTool, describeTool } from "../src/core"
test("SQL generation escapes dialect identifiers and values and batches inserts", async () => {
  for (const [dialect, token] of [
    ["PostgreSQL", "BOOLEAN"],
    ["MySQL / MariaDB", "TINYINT(1)"],
    ["SQLite", "INTEGER"],
    ["SQL Server", "BIT"],
  ]) {
    const s = String(
      (
        await runTool("csv-to-sql", describeTool("csv-to-sql").example, {
          dialect,
          batch: 1,
        })
      ).value,
    )
    expect(s).toContain(token)
    expect(s).toContain("O''Hopper")
    expect(s.match(/INSERT INTO/g)).toHaveLength(3)
  }
  const json = await runTool("json-to-sql", '[{"first":1},{"last":"a"}]')
  expect(json.value).toContain("(1, NULL)")
  expect((await runTool("sql-in-clause", "1\n1\n2")).value).toBe(
    '"id" IN (\n  1, 2\n)',
  )
  expect(
    (await runTool("sql-insert-generator", "hi\nlocal", { table: 'a"b' }))
      .value,
  ).toContain('"a""b"')
})
