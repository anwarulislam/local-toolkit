import { test, expect } from "bun:test"
import { suggestTools, createHandoff } from "../src/core/handoff"
test("suggests specific tools first, handles unknown files and respects ordered batches", () => {
  const j = { name: "data.JSON", type: "" },
    pdf = { name: "a.pdf", type: "application/pdf" }
  expect(suggestTools([j])[0]).toBe("json-formatter")
  expect(suggestTools([pdf, pdf])[0]).toBe("pdf-merge")
  expect(suggestTools([j, pdf])).toContain("zip-create")
  expect(suggestTools([j, pdf])).not.toContain("pdf-merge")
  expect(suggestTools([{ name: "raw.unknown", type: "" }])).toContain(
    "file-inspector",
  )
  const channel = createHandoff(),
    files = [new File(["a"], "one")]
  channel.put("a", files)
  expect(channel.take("b")).toEqual([])
  expect(channel.take("a")).toEqual(files)
  expect(channel.take("a")).toEqual([])
})
