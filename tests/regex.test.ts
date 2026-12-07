import { test, expect } from "bun:test"
import { runTool } from "../src/core"
test("regex jobs preserve Unicode boundaries, replacement captures and split parts", async () => {
  const r = await runTool("regex-tester", "🎨x", {
    pattern: "(?=.)",
    flags: "gu",
  })
  expect(
    JSON.parse(String(r.metrics?.rows)).map((x: { start: number }) => x.start),
  ).toEqual([0, 2])
  expect(
    (await runTool("regex-library", "ann@test.org", { replace: true })).value,
  ).toBe("<ann at test.org>")
  expect(
    (await runTool("regex-splitter", "a,,b", { pattern: ",", drop: false }))
      .value,
  ).toBe("a\n\nb")
  expect(
    (
      await runTool("regex-match-extractor", "a1 a4 a1", {
        pattern: "a(\\d)",
        capture: "Group 1",
        unique: true,
      })
    ).value,
  ).toBe("1\n4")
  await expect(runTool("regex-tester", "x", { pattern: "[" })).rejects.toThrow()
})
