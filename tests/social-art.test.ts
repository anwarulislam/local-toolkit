import { expect, test } from "bun:test"
import {
  artRoutes,
  artSizes,
  backgrounds,
} from "../src/core/engines/social-art-specs"
import { describeTool, runTool } from "../src/core"
import { suggestTools } from "../src/core/handoff"
test("all twelve art routes declare their canvas size, input type and matching photo suggestions", () => {
  expect(Object.keys(artRoutes)).toHaveLength(12)
  expect(Object.keys(artSizes)).toHaveLength(13)
  expect(backgrounds).toHaveLength(14)
  const suggestions = suggestTools([{ type: "image/png", name: "art.png" }])
  for (const [id, preset] of Object.entries(artRoutes)) {
    expect(
      describeTool(id).fields.find((f) => f.key === "preset")?.initial,
    ).toBe(preset)
    expect(suggestions).toContain(id)
  }
})
test("optional photo and hex values are checked programmatically", async () => {
  await expect(runTool("social-image-maker", "not a file")).rejects.toThrow(
    "empty input",
  )
  await expect(
    runTool("social-image-maker", "", { color1: "bad" }),
  ).rejects.toThrow("hex")
  await expect(
    runTool("profile-picture-maker", "", { format: "JPG" }),
  ).rejects.toThrow("PNG")
})
