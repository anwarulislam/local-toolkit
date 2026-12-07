import { test, expect } from "bun:test"
import catalog from "../src/catalog/generated.json"
import { categories, readPlans } from "../scripts/catalog"
import { integrationReport } from "../scripts/integrations"
import { liveIds } from "../src/core/manifest"

test("catalog has unique tools, valid owners and resolvable memberships", () => {
  const ids = new Set(catalog.tools.map((t) => t.id))
  expect(ids.size).toBe(548)
  expect(catalog.tools.length).toBe(ids.size)
  expect(catalog.collections.map((c) => c.id)).toEqual(categories)
  for (const collection of catalog.collections)
    for (const id of collection.ids) expect(ids.has(id)).toBe(true)
  for (const tool of catalog.tools)
    expect(catalog.collections.find((c) => c.id === tool.owner)?.ids).toContain(
      tool.id,
    )
})

test("integration inventory lists every available tool exactly once", () => {
  const listed = [...integrationReport().matchAll(/#tool-([a-z0-9-]+)\)/g)].map(
    (m) => m[1],
  )
  expect(listed.sort()).toEqual([...liveIds].sort())
})

// Personal planning documents are optional and never shipped with a clone.
test.skipIf(!(await Bun.file("plans/categories/images.md").exists()))(
  "local specifications match the catalog",
  async () => {
    expect(await readPlans()).toEqual(catalog)
  },
)
test.skipIf(!(await Bun.file("plans/integrations.md").exists()))(
  "local inventory is current",
  async () => {
    expect(await Bun.file("plans/integrations.md").text()).toBe(
      integrationReport(),
    )
  },
)

test("published checklist marks every unique tool against the current manifest", async () => {
  const { implementationChecklist } =
    await import("../scripts/implementation-checklist")
  const report = await Bun.file("docs/implementation-checklist.md").text()
  expect(report).toBe(implementationChecklist())
  const rows = [...report.matchAll(/^- \[([x ])\] .+ \(`([a-z0-9-]+)`\)$/gm)]
  expect(rows.map((r) => r[2]).sort()).toEqual(
    catalog.tools.map((t) => t.id).sort(),
  )
  expect(
    rows
      .filter((r) => r[1] === "x")
      .map((r) => r[2])
      .sort(),
  ).toEqual([...liveIds].sort())
})
