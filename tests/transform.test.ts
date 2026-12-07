import { test, expect } from "bun:test"
import { transformBox } from "../src/core/engines/transform"
import { describeTool } from "../src/core"
test("frame sizes, rotation, circular and anchored crop reproduce reference geometry", () => {
  for (const [id, W, H] of [
    ["image-transform", 160, 100],
    ["batch-rotate", 160, 100],
    ["batch-crop", 100, 100],
    ["image-border", 196, 136],
    ["circle-crop", 100, 100],
    ["rounded-corners", 160, 100],
  ] as const) {
    const o = Object.fromEntries(
      describeTool(id).fields.map((f) => [f.key, f.initial]),
    )
    expect(transformBox(160, 100, o)).toMatchObject({ W, H })
    if (id === "image-border")
      expect(
        transformBox(160, 100, { ...o, angle: "90", crop: "4:3" }),
      ).toMatchObject({ W: 126, H: 101 })
    expect(
      transformBox(160, 100, { ...o, crop: "1:1", anchor: "Right" }).x,
    ).toBe(60)
  }
})
