import { test, expect } from "bun:test"
import { runTool } from "../src/core"
import { unzipSync } from "fflate"
test("rename exports the previewed numbered or deduplicated names", async () => {
  const files = [new File(["a"], "cat.txt"), new File(["b"], "cat.txt")]
  for (const [pattern, expected] of [
    ["{name}", ["cat.txt", "cat (2).txt"]],
    ["{n}-{name}", ["01-cat.txt", "02-cat.txt"]],
  ] as const) {
    const r = await runTool("batch-rename", files, { pattern })
    expect(
      Object.keys(
        unzipSync(new Uint8Array(await (r.value as Blob).arrayBuffer())),
      ),
    ).toEqual([...expected])
  }
})
