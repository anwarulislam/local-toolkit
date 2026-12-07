import { expect, test } from "bun:test"
import { tools } from "../src/catalog"
import { toolAppearance, collectionGlyphs } from "../src/catalog/appearance"
test("every catalog entry has an operation or collection icon and a known palette", () => {
  const icons = new Set()
  for (const t of tools) {
    const a = toolAppearance(t.id, t.owner)
    expect(a.color in collectionGlyphs).toBe(true)
    expect(a.glyph).toBeTruthy()
    icons.add(a.glyph)
  }
  expect(icons.size).toBeGreaterThan(25)
})
