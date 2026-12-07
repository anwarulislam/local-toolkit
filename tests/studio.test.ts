import { expect, test } from "bun:test"
import { describeTool, runTool } from "../src/core"
import { studioLayout } from "../src/core/engines/studio-layout"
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
import { readMarks } from "../src/core/engines/annotations"
import { sourcePoint } from "../src/core/engines/studio-layout"
test("annotations stay anchored to the screenshot within a rotated canvas", () => {
  const o = validate(describeTool("screenshot-studio").fields, {
    frame: "None",
    rotate: 15,
    aspect: "1:1",
    padding: 10,
  })
  expect(sourcePoint(0.5, 0.5, 320, 160, o)).toEqual({ x: 50, y: 50 })
  expect(sourcePoint(0, 0, 320, 160, o)).toBeNull()
  const m = {
    type: "Box" as const,
    x: 4,
    y: 5,
    w: 40,
    h: 50,
    color: "#00ffcc",
    text: "",
  }
  expect(readMarks(JSON.stringify([m]))).toEqual([m])
  for (const v of [
    [{ ...m, w: 101 }],
    [{ ...m, x: 90 }],
    [{ ...m, type: "unknown" }],
    Array(41).fill(m),
  ])
    expect(() => readMarks(JSON.stringify(v))).toThrow("annotations")
})
