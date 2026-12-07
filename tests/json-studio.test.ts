import { test, expect } from "bun:test"
import { runTool } from "../src/core"
test("JSON studio merges array schemas, computes common required fields and serializes JSON Lines", async () => {
  const r = await runTool("json-schema", '[{"x":1,"a":true},{"x":4.5}]')
  const d = JSON.parse(String(r.value))
  expect(d.items.required).toEqual(["x"])
  expect(d.items.properties.x.type).toBe("number")
  expect(r.metrics?.depth).toBe(3)
  expect(
    (
      await runTool("json-studio", '{"z":1,"a":2}\n{"x":3}', {
        lines: true,
        sort: true,
      })
    ).value,
  ).toBe('{"a":2,"z":1}\n{"x":3}')
  expect(
    (await runTool("json-viewer", '[{"a":2},{"b":"x"}]', { view: "CSV" }))
      .value,
  ).toBe("a,b\n2,\n,x")
})
