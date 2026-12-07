import { test, expect } from "bun:test"
import { runTool, suggestTools, type BatchItem } from "../src/core"

test("batch resize validates the queue and reports each bad image", async () => {
  const broken = new File(["broken"], "b.png"),
    items: BatchItem[] = []
  await expect(
    runTool(
      "batch-resize",
      [broken, broken],
      {},
      { onItem: (item) => items.push(item) },
    ),
  ).rejects.toThrow("No images")
  expect(items.map((it) => it.index)).toEqual([0, 1])
  expect(items.every((it) => it.error?.includes("supported"))).toBe(true)
  await expect(
    runTool("batch-resize", Array(101).fill(broken)),
  ).rejects.toThrow("100")
  expect(suggestTools([broken, broken])).toContain("batch-resize")
})
test("batch processing can be aborted between items and rejects invalid sizing", async () => {
  const controller = new AbortController(),
    f = new File(["bad"], "bad.png")
  let processed = 0
  await expect(
    runTool(
      "batch-resize",
      [f, f],
      {},
      {
        signal: controller.signal,
        onItem: () => {
          processed++
          controller.abort()
        },
      },
    ),
  ).rejects.toThrow()
  expect(processed).toBe(1)
  await expect(runTool("batch-resize", [f], { longest: 0 })).rejects.toThrow(
    "Longest side",
  )
})

test("batch conversion accepts mixed raster formats and validates per-image options", async () => {
  const png = new File(["png"], "a.png"),
    jpeg = new File(["jpeg"], "b.jpg")
  expect(suggestTools([png, jpeg]).slice(0, 4)).toContain("batch-convert")
  expect(suggestTools([png, new File(["pdf"], "a.pdf")])).not.toContain(
    "batch-convert",
  )
  const items: BatchItem[] = []
  await expect(
    runTool(
      "batch-convert",
      [png, jpeg],
      {},
      {
        itemOptions: [{ backgroundColor: "orange" }, { format: "invalid" }],
        onItem: (r) => items.push(r),
      },
    ),
  ).rejects.toThrow("No images")
  expect(items[0].error).toMatch(/hex color/)
  expect(items[1].error).toMatch(/Output format/)
})

test("multiple images offer batch compression, with WebP at 72% quality", async () => {
  const { describeTool } = await import("../src/core")
  const inputs = [new File([], "photo.jpg"), new File([], "other.png")]
  expect(suggestTools(inputs).slice(0, 4)).toContain("batch-compress")
  const defaults = Object.fromEntries(
    describeTool("batch-compress").fields.map((f) => [f.key, f.initial]),
  )
  expect(defaults).toMatchObject({
    format: "WebP",
    resize: "None",
    quality: 72,
  })
  await expect(
    runTool("batch-compress", inputs, { quality: 0 }),
  ).rejects.toThrow("Quality")
})
