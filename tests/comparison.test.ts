import { test, expect } from "bun:test"
import { applyPatch } from "diff"
import { runTool } from "../src/core"
test("line changes align and unified patches apply cleanly", async () => {
  const a = "One\nTwo\nThree\n",
    b = "One\nNew\nThree\n"
  for (const id of ["diff-checker", "text-diff", "markdown-diff"]) {
    const r = await runTool(id, a, { modified: b })
    expect(r.metrics).toEqual({ additions: 1, deletions: 1 })
    expect(applyPatch(a, String(r.value))).toBe(b)
  }
  const report = JSON.parse(
    String(
      (await runTool("text-diff", a, { modified: b, format: "Report" })).value,
    ),
  )
  expect(report.rows[1]).toEqual({
    left: 2,
    right: 2,
    oldText: "Two",
    newText: "New",
    kind: "change",
  })
})
test("semantic mode normalizes key order and preserves big integer literals", async () => {
  const r = await runTool("json-diff", '{"b":1,"a":9007199254740993}', {
    modified: '{"a":9007199254740993,"b":1}',
  })
  expect(r.metrics?.additions).toBe(0)
  await expect(runTool("json-diff", "{", { modified: "{}" })).rejects.toThrow(
    "Original JSON",
  )
})
test("ignore case and whitespace when selected", async () => {
  const r = await runTool("text-diff", " Hey ", {
    modified: "hey",
    ignoreWhitespace: true,
    ignoreCase: true,
  })
  expect(r.metrics?.deletions).toBe(0)
})
