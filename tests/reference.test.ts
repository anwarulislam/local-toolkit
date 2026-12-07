import { test, expect } from "bun:test"
import { runTool } from "../src/core"
test("reference search, file signatures, scalar values and encodings", async () => {
  const rows = async (id: string, s: string) =>
    JSON.parse(String((await runTool(id, s)).value))
  expect((await rows("http-status", "rate limit"))[0][0]).toBe("429")
  expect(
    (await rows("http-headers-reference", "ETag")).some(
      (r: string[]) => r[0] === "ETag",
    ),
  ).toBe(true)
  expect((await rows("ascii-table", "horizontal tab"))[0][1]).toBe("9")
  expect((await rows("unicode-inspector", "🎨"))[0]).toEqual([
    "🎨",
    "U+1F3A8",
    "127912",
    "F0 9F 8E A8",
    "D83C DFA8",
    "&#127912;",
    "Symbol",
  ])
  const mime = await runTool(
    "mime-lookup",
    new File(['{"value":3}'], "untyped.bin"),
    { query: "image/png" },
  )
  expect(JSON.parse(String(mime.metrics?.file)).contents).toBe(
    "application/json",
  )
  expect(JSON.parse(String(mime.value))[0][0]).toBe(".png")
})
