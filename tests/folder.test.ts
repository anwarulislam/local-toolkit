import { test, expect } from "bun:test"
import { runTool } from "../src/core"
test("folder reports group metadata without reading content", async () => {
  const a = new File(["a"], "a.txt"),
    b = new File(["bbb"], "b.txt")
  Object.defineProperty(b, "webkitRelativePath", { value: "docs/b.txt" })
  const files = [a, b]
  const report = async (id: string, view?: string) =>
    JSON.parse(String((await runTool(id, files, view ? { view } : {})).value))
  expect((await report("file-size-analyzer")).largest.name).toBe("docs/b.txt")
  expect((await report("folder-inspector")).rows).toEqual([
    { name: "Text", bytes: 4, files: 2 },
  ])
  expect((await report("folder-inspector", "By folder")).rows[0].name).toBe(
    "docs",
  )
})
