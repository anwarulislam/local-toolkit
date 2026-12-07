import { test, expect } from "bun:test"
import { applyMatte } from "../src/core/engines/matte"
const base = {
  softness: 1,
  tolerance: 12,
  target: "auto",
  color: "#ffffff",
  fringe: true,
  replace: false,
}
test("edge connectivity, enclosed holes and decontaminated edges match the reference fixture", () => {
  const w = 96,
    h = 64,
    src = new Uint8ClampedArray(w * h * 4).fill(255)
  for (let y = 10; y < 50; y++)
    for (let x = 15; x < 75; x++)
      if (!(x >= 34 && x < 49 && y >= 20 && y < 35))
        src.set([156, 35, 68, 255], 4 * (y * w + x))
  const p = (x: number, y: number) => 4 * (y * w + x),
    edge = applyMatte(src, w, h, { ...base, method: "From edges" }),
    all = applyMatte(src, w, h, { ...base, method: "Everywhere" })
  expect(edge.target).toBe("#ffffff")
  expect(edge.removed).toBe(61)
  expect(all.removed).toBe(65)
  expect(edge.data[p(40, 25) + 3]).toBe(255)
  expect(all.data[p(40, 25) + 3]).toBe(0)
  expect(Array.from(edge.data.slice(p(15, 25), p(15, 25) + 4))).toEqual([
    106, 0, 0, 170,
  ])
})
test("green screen suppresses spill, replacement is opaque and preserves the subject", () => {
  const src = new Uint8ClampedArray([
    0, 255, 0, 255, 135, 50, 35, 255, 0, 0, 0, 0,
  ])
  const r = applyMatte(src, 3, 1, {
    ...base,
    method: "Green screen",
    target: "#00ff00",
    softness: 0,
    tolerance: 50,
    replace: true,
    color: "#0000ff",
  })
  expect(Array.from(r.data)).toEqual([
    0, 0, 255, 255, 135, 50, 35, 255, 0, 0, 255, 255,
  ])
})
