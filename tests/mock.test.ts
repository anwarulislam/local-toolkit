import { test, expect } from "bun:test"
import { runTool } from "../src/core"
test("seeded generators share identities and restrict synthetic emails to example.com", async () => {
  const r = await runTool("mock-json", "", { count: 12 }),
    data = JSON.parse(String(r.value))
  expect(data).toHaveLength(12)
  expect(data[0].email).toEndWith("@example.com")
  expect(data[0].id).toBe(1)
  expect((await runTool("mock-json", "", { count: 12 })).value).toBe(r.value)
  expect(JSON.parse(String(r.metrics?.preview))).toHaveLength(8)
  expect((await runTool("mock-csv", "", { count: 2 })).value).toStartWith(
    "id,name,email,age,plan,createdAt",
  )
  expect(
    (await runTool("mock-data-generator", "", { format: "TS", count: 2 }))
      .value,
  ).toContain("export interface Row")
  expect(
    (await runTool("mock-data-generator", "", { format: "SQL", count: 2 }))
      .value,
  ).toContain('INSERT INTO "users"')
})
