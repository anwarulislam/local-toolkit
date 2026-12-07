import { test, expect } from "bun:test"
import { runTool } from "../src/core"
test("flatten and rebuild arrays, empty containers, and own prototype-named keys", async () => {
  for (const separator of [".", "_", "/"]) {
    const doc = '{"a":{"b":[{},[],{"value":10}]},"__proto__":{"test":1}}',
      r = await runTool("json-flatten", doc, { separator })
    expect(
      JSON.parse(String(r.value))[
        "a" + separator + "b[2]" + separator + "value"
      ],
    ).toBe(10)
    const back = await runTool("json-unflatten", String(r.value), { separator })
    expect(JSON.parse(String(back.value))).toEqual(JSON.parse(doc))
    expect(Object.hasOwn(Object.prototype, "test")).toBe(false)
  }
})
test("RFC JSONPath filters and nested TypeScript optional fields", async () => {
  const text = '{"a":[{"cost":5,"note":"ok"},{"cost":20}]}'
  expect(
    JSON.parse(
      String(
        (await runTool("json-path", text, { path: "$.a[?(@.cost < 10)].note" }))
          .value,
      ),
    ),
  ).toEqual(["ok"])
  const ts = String((await runTool("json-to-typescript", text)).value)
  expect(ts).toContain("note?: string;")
  expect(ts).toContain("a: A[];")
  expect(ts).toContain("export interface Root")
})
test("escapes round-trip, conflicts and large integers fail explicitly", async () => {
  const text = '💾\n"héllo"'
  expect(
    (
      await runTool(
        "json-unescape",
        String((await runTool("json-escape", text)).value),
      )
    ).value,
  ).toBe(text)
  await expect(runTool("json-unflatten", '{"a":1,"a.b":2}')).rejects.toThrow(
    "Conflicting",
  )
  await expect(
    runTool("json-flatten", '{"n":9007199254740993}'),
  ).rejects.toThrow("precision")
})
