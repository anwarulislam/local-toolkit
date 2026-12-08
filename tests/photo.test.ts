import { test, expect } from "bun:test"
import {
  aspect,
  centered,
  dragCrop,
  checkSize,
  full,
  frameBox,
} from "../src/core/engines/photo-geometry"
import {
  newPhoto,
  turnPhoto,
  textLayer,
  resetGeometry,
  oriented,
} from "../src/core/engines/photo-model"
import { photoRatios, photoIds } from "../src/core/engines/photo-specs"
import { describeTool } from "../src/core/manifest"
const size = { w: 1200, h: 800 }
test("single-photo entry points accept one file, batch tools retain multiple input", () => {
  for (const id of photoIds) expect(describeTool(id).input).toBe("file")
  for (const id of ["batch-crop", "image-transform", "batch-rotate"])
    expect(describeTool(id).input).toBe("files")
})
test("crop geometry keeps the requested source pixels", () => {
  const square = centered(size, 1)
  expect(square).toEqual({ x: 200, y: 0, w: 800, h: 800 })
  expect(dragCrop(square, size, "move", -135, 300, 1)).toEqual({
    x: 65,
    y: 0,
    w: 800,
    h: 800,
  })
  expect(dragCrop(square, size, "move", 500, -300, 1)).toEqual({
    x: 400,
    y: 0,
    w: 800,
    h: 800,
  })
  expect(dragCrop(square, size, "nw", 100, 100, 1)).toEqual({
    x: 300,
    y: 100,
    w: 700,
    h: 700,
  })
  expect(dragCrop(square, size, "e", -200, 40, 1)).toEqual({
    x: 200,
    y: 100,
    w: 600,
    h: 600,
  })
  expect(dragCrop(full(size), size, "sw", 50, -120, 0)).toEqual({
    x: 50,
    y: 0,
    w: 1150,
    h: 680,
  })
  expect(() => checkSize(10000, 6000)).toThrow("48 MP")
})
test("every handle remains in bounds and keeps the aspect lock", () => {
  for (const label of photoRatios) {
    const ratio = aspect(label, size),
      start = centered(size, ratio)
    for (const handle of ["n", "s", "e", "w", "nw", "ne", "sw", "se"])
      for (const delta of [-2000, -117, 97, 2000]) {
        const b = dragCrop(start, size, handle, delta, delta, ratio)
        expect(
          b.x >= 0 &&
            b.y >= 0 &&
            b.w >= 1 &&
            b.h >= 1 &&
            b.x + b.w <= size.w &&
            b.y + b.h <= size.h,
        ).toBe(true)
        if (ratio)
          expect(Math.abs(b.w - ratio * b.h)).toBeLessThanOrEqual(
            Math.max(1, ratio),
          )
      }
  }
})
test("rotations and flips carry the crop and text together without resampling", () => {
  const p = newPhoto(size)
  p.layers = [textLayer({ x: 100, y: 40, w: 300, h: 100 }, "Title")]
  p.crop = { x: 65, y: 10, w: 600, h: 400 }
  p.ratio = "3:2"
  const right = turnPhoto(p, size, "right")
  expect(oriented(size, right)).toEqual({ w: 800, h: 1200 })
  expect(right.crop).toEqual({ x: 390, y: 65, w: 400, h: 600 })
  expect(right.ratio).toBe("2:3")
  expect(turnPhoto(right, size, "left")).toEqual(p)
  const flip = turnPhoto(right, size, "horizontal")
  expect(flip.crop.x).toBe(10)
  expect(resetGeometry(flip, size).layers).toEqual(p.layers)
})

test("frame layouts preserve the photo aspect and leave room for the bottom mat", () => {
  for (const style of ["None", "Border", "Polaroid"]) {
    const b = frameBox(1200, 800, style, 10)
    expect(b.w / b.h).toBeCloseTo(1.5)
    expect(b.x * 2 + b.w).toBeCloseTo(1200)
    expect(b.y * (style === "Polaroid" ? 4 : 2) + b.h).toBeCloseTo(800)
  }
})
