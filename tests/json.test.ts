import { test, expect } from "bun:test"
import { runTool } from "../src/core"
test("preserves large integers, negative zero, repeated keys and actual string escaping", async () => {
  const source = '{"x":9007199254740993,"x":-0,"a":"a  b"}'
  expect((await runTool("json-minifier", source)).value).toBe(source)
  expect(
    (await runTool("json-sort-keys", source, { layout: "Compact" })).value,
  ).toBe('{"a":"a  b","x":9007199254740993,"x":-0}')
})
test("pretty prints with selected indent and validates strict syntax", async () => {
  expect(
    (await runTool("json-formatter", "[1,2]", { indent: "Tab" })).value,
  ).toBe("[\n\t1,\n\t2\n]")
  expect((await runTool("json-validator", "null")).value).toBe("Valid JSON")
  for (const invalid of ["{\n bad}", "[1,]", "// note\n1", ""])
    await expect(runTool("json-validator", invalid)).rejects.toThrow(
      /Line \d+, column \d+/,
    )
})
test("rejects unknown tools and invalid fields in the UI-independent entry point", async () => {
  await expect(runTool("missing", "")).rejects.toThrow("Unknown")
  await expect(
    runTool("json-formatter", "1", { sort: "true" }),
  ).rejects.toThrow("Invalid")
  await expect(runTool("json-formatter", "1", { extra: true })).rejects.toThrow(
    "Unknown option",
  )
  await expect(runTool("json-validator", new Blob(["42"]))).rejects.toThrow(
    "Expected text",
  )
})
