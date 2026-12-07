import { test, expect } from "bun:test"
import { filmSheet, frameTimes } from "../src/core/engines/video-frames"
test("frame sampling uses interval midpoints and sheet keeps labels and gutters", () => {
  const t = frameTimes(1, 12)
  expect(t[0].toFixed(2)).toBe("0.04")
  expect(t.at(-1)!.toFixed(2)).toBe("0.96")
  const s = filmSheet(160, 100, 12, 4)
  expect([s.W, s.H]).toEqual([680, 398])
  expect(s.pos(5)).toEqual({ x: 176, y: 138 })
})
