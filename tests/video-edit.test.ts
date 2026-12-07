import { test, expect } from "bun:test"
import { videoBox, videoEditSpecs } from "../src/core/engines/video-edit-specs"
test("video crop is anchored before rotation and encoder dimensions are even", () => {
  const defaults = Object.fromEntries(
    videoEditSpecs[0].fields.map((f) => [f.key, f.initial]),
  )
  expect(videoBox(160, 100, { ...defaults, crop: "1:1", x: 100 })).toEqual({
    x: 60,
    y: 0,
    cw: 100,
    ch: 100,
    angle: 0,
    width: 100,
    height: 100,
  })
  const b = videoBox(160, 100, {
    ...defaults,
    crop: "16:9",
    rotate: "90° ↺",
    size: 50,
  })
  expect(b.height).toBe(80)
  expect(b.width).toBe(46)
  expect(b.y).toBe(5)
})
