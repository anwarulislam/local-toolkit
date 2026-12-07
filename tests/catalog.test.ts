import { test, expect } from "bun:test"
import catalog from "../src/catalog/generated.json"
import { readPlans } from "../scripts/catalog"
test("catalog matches all planned routes, owners and memberships", async () => {
  expect(catalog).toEqual(await readPlans())
  expect(catalog.tools).toHaveLength(548)
  expect(catalog.collections).toHaveLength(13)
  for (const tool of catalog.tools)
    expect(catalog.collections.find((c) => c.id === tool.owner)?.ids).toContain(
      tool.id,
    )
})
import { integrationReport } from "../scripts/integrations"
test("integration inventory matches every available tool", async () => {
  expect(await Bun.file("plans/integrations.md").text()).toBe(
    integrationReport(),
  )
})
