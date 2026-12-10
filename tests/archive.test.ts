import { expect, test } from "bun:test"
import { zipSync, unzipSync } from "fflate"
import { runTool } from "../src/core"
test("ZIP extraction preserves selected paths and bytes", async () => {
  const zip = new Blob([
    new Uint8Array(
      zipSync({
        "docs/a.txt": new Uint8Array([3]),
        "b.txt": new Uint8Array([4]),
      }),
    ),
  ])
  expect(
    JSON.parse(
      String((await runTool("zip-tool", zip, { output: "List" })).value),
    ),
  ).toHaveLength(2)
  const file = await runTool("zip-tool", zip, {
    output: "File",
    entries: "[0]",
  })
  expect(file.filename).toBe("a.txt")
  const bundle = await runTool("zip-tool", zip, { entries: "[1]" })
  expect(
    Object.keys(
      unzipSync(new Uint8Array(await (bundle.value as Blob).arrayBuffer())),
    ),
  ).toEqual(["b.txt"])
})
