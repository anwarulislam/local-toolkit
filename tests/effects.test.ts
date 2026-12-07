import { expect, test } from "bun:test"
import { describeTool } from "../src/core"
import { effectModes } from "../src/core/engines/effects-specs"
import { effectPixels } from "../src/core/engines/effects"
import { validate } from "../src/core/types"

const defaults = validate(describeTool("image-effects").fields, {})
test("each effect route starts in the corresponding mode", () => {
  for (const [id, effect] of effectModes) {
    if (id) expect(validate(describeTool(id).fields, {}).effect).toBe(effect)
  }
  expect(defaults.effect).toBe("Duotone")
})
test("effect exports reproduce reference colors on a known opaque pixel", () => {
  const src = new Uint8ClampedArray([35, 69, 118, 255])
  const colors: Record<string, number[]> = {
    Grayscale: [64, 64, 64],
    Sepia: [89, 79, 62],
    Invert: [220, 186, 137],
    Duotone: [77, 67, 32],
    Posterize: [0, 85, 85],
    Solarize: [35, 69, 118],
    "Threshold (black & white)": [0, 0, 0],
    "Edge detection": [0, 0, 0],
    Colorize: [64, 64, 64],
    "Brightness & contrast": [19, 59, 116],
    "Hue shift": [118, 35, 110],
    "Warm / cool": [53, 69, 100],
  }
  for (const [effect, rgb] of Object.entries(colors))
    expect([...effectPixels(src, 1, 1, { ...defaults, effect })]).toEqual([
      ...rgb,
      255,
    ])
})
test("every mode preserves source alpha and offers an exact zero-strength bypass", () => {
  const src = new Uint8ClampedArray([
    12, 230, 93, 112, 55, 100, 20, 0, 140, 15, 45, 255, 150, 89, 72, 200,
  ])
  for (const [, effect] of effectModes) {
    const o = { ...defaults, effect }
    const pixels = effectPixels(src, 2, 2, o, () => 0.25)
    expect(pixels.filter((_, i) => i % 4 === 3)).toEqual(
      src.filter((_, i) => i % 4 === 3),
    )
    expect(effectPixels(src, 2, 2, { ...o, strength: 0 })).toEqual(src)
  }
  expect(() => effectPixels(src, 2, 3, defaults)).toThrow("dimensions")
})
