import { test, expect } from "bun:test"
import { runTool } from "../src/core"
test("CSV studio applies edits, filtering, grouping and typed exports without mutating the source", async () => {
  const s = "place,qty\n East ,3\nWest,2\nEast,3\nWest,5",
    r = await runTool("csv-chart", s, {
      ops: JSON.stringify([{ kind: "trim" }, { kind: "dedupe" }]),
      measure: "Sum",
      format: "JSON",
    })
  const d = JSON.parse(String(r.metrics?.report))
  expect(d.total).toBe(3)
  expect(d.chart).toEqual([
    ["East", 3],
    ["West", 7],
  ])
  expect(JSON.parse(String(r.value))[0].qty).toBe(3)
  const x = await runTool("csv-analyzer", s, { query: "west", filtered: true })
  expect(JSON.parse(String(x.metrics?.report)).count).toBe(2)
  expect(x.value).not.toContain("East")
  const v = await runTool("csv-studio", s, {
    ops: JSON.stringify([
      {
        kind: "replace",
        column: 0,
        regex: true,
        find: "^West$",
        value: "South",
      },
    ]),
  })
  expect(v.value).toContain("South,2")
})
