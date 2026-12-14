import { test, expect } from "bun:test"
import { suggestTools, createHandoff } from "../src/core/handoff"
test("suggests specific tools first, handles unknown files and respects ordered batches", () => {
  const j = { name: "data.JSON", type: "" },
    pdf = { name: "a.pdf", type: "application/pdf" }
  expect(suggestTools([j])[0]).toBe("json-formatter")
  expect(suggestTools([pdf, pdf])[0]).toBe("pdf-merge")
  expect(suggestTools([j, pdf])).toContain("zip-create")
  expect(suggestTools([j, pdf])).not.toContain("pdf-merge")
  const opaque = suggestTools([{ name: "raw.unknown", type: "" }])
  expect(opaque[0]).toBe("file-inspector")
  expect(opaque).toContain("mime-lookup")
  expect(opaque).not.toContain("keyboard-tester")
  expect(opaque).not.toContain("javascript-playground")
  const channel = createHandoff(),
    files = [new File(["a"], "one")]
  channel.put("a", files)
  expect(channel.take("b")).toEqual([])
  expect(channel.take("a")).toEqual(files)
  expect(channel.take("a")).toEqual([])
})
test("detected types outrank misleading extensions and exclude incompatible presets", async () => {
  const { recognizeFiles } = await import("../src/core/recognize")
  const png = new File(
    [
      Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/1XkAAAAASUVORK5CYII=",
        "base64",
      ),
    ],
    "wrong.pdf",
    { type: "application/pdf" },
  )
  const list = suggestTools(await recognizeFiles([png]))
  expect(list).toContain("png-to-jpg")
  expect(list).not.toContain("jpg-to-webp")
  expect(list).not.toContain("pdf-extract")
  expect(suggestTools([{ name: "clipboard", type: "image/png" }])).toContain(
    "image-resize",
  )
  expect(suggestTools(Array(3).fill({ name: "a", type: "" }))).not.toContain(
    "file-compare",
  )
})
test("SDK recognizes clipboard JSON and prefers a text tool for plain prose", async () => {
  const sdk = await import("../src/core")
  const text = new File(['{"hello":"world"}'], "clipboard.txt", {
    type: "text/plain",
  })
  expect(sdk.suggestTools(await sdk.recognizeFiles([text]))[0]).toBe(
    "json-formatter",
  )
  expect(
    sdk.suggestTools([{ name: "table.json", type: "text/plain" }])[0],
  ).toBe("json-formatter")
  expect(sdk.suggestTools([{ name: "memo.txt", type: "text/plain" }])[0]).toBe(
    "word-counter",
  )
})
