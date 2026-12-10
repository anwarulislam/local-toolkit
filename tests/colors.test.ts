import { test, expect } from "bun:test"
import { colorSet } from "../src/core/engines/colors"
test("tints, shades and complementary colors use the selected base", () => {
  const r = colorSet({
    mode: "Harmonies",
    color: "#7b9cff",
    harmony: "Complementary",
    count: 5,
  })
  expect(r.tints[0]).toBe("#91adff")
  expect(r.shades[4]).toBe("#151a2b")
  expect(r.colors).toEqual(["#7b9cff", "#ffde7b"])
})
