import { expect, test } from "bun:test"
import { describeTool, runTool } from "../src/core"
import { studioLayout } from "../src/core/engines/studio"
import { validate } from "../src/core/types"
import { suggestTools } from "../src/core/handoff"
test("screenshot recommendations, layout and export constraints", async () => {
  const spec = describeTool("screenshot-studio")
  expect(
    suggestTools([{ name: "Screen Shot.png", type: "image/png" }])[0],
  ).toBe(spec.id)
  const o = validate(spec.fields, { frame: "None", padding: 0 })
  expect(studioLayout(160, 80, o)).toMatchObject({ W: 160, H: 80 })
  expect(
    studioLayout(160, 80, { ...o, aspect: "1:1", scale: "2×" }),
  ).toMatchObject({ W: 320, H: 320 })
  expect(studioLayout(160, 80, { ...o, rotate: 20 }).H).toBeGreaterThan(80)
  expect(() => studioLayout(8000, 8000, { ...o, scale: "3×" })).toThrow("limit")
  await expect(runTool(spec.id, new Blob(["text"]))).rejects.toThrow(
    "supported",
  )
})
