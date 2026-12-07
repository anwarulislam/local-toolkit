import { expect, test } from "bun:test"
import { GIFEncoder } from "gifenc"
import { parseGIF, decompressFrames } from "gifuct-js"
import { appendFrame } from "../src/core/engines/gif"
test("GIF encoding preserves frame timing, transparency and independent palettes", () => {
  const g = GIFEncoder()
  for (const [r, b, delay] of [
    [255, 0, 110],
    [0, 255, 230],
  ])
    appendFrame(
      g,
      new Uint8ClampedArray([r, 0, b, 255, 0, 0, 0, 0]),
      2,
      1,
      64,
      delay,
      true,
    )
  g.finish()
  const gif = parseGIF(new Uint8Array(g.bytes()).buffer),
    frames = decompressFrames(gif, true)
  expect(frames.map((f) => f.delay)).toEqual([110, 230])
  expect(Array.from(frames[0].patch)).toEqual([255, 0, 0, 255, 0, 0, 0, 0])
  expect(Array.from(frames[1].patch.slice(0, 4))).toEqual([0, 0, 255, 255])
})
