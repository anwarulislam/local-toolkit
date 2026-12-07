import { expect, test } from "bun:test"
import {
  arrange,
  contactLayout,
  spriteLayout,
  tileLayout,
} from "../src/core/engines/compose-layout"
const sizes = [
  { w: 160, h: 100 },
  { w: 60, h: 130 },
]
test("matched stitch geometry only downsizes and centers native-sized images when unmatched", () => {
  expect(
    arrange(sizes, {
      layout: "Side by side",
      match: true,
      align: "Center",
      gap: 0,
    }),
  ).toMatchObject({ w: 206, h: 100 })
  expect(
    arrange(sizes, { layout: "Stacked", match: true, align: "Center", gap: 0 }),
  ).toMatchObject({ w: 60, h: 168 })
  expect(
    arrange(sizes, {
      layout: "Side by side",
      match: false,
      align: "Bottom",
      gap: 3,
    }).rects[0].y,
  ).toBe(30)
})
test("contact sheet dimensions include title, labels and empty columns", () => {
  for (const [cell, gap, title, labels, w, h] of [
    [120, 24, "Demo", true, 600, 250],
    [360, 24, "", true, 1560, 459],
    [360, 24, "Demo", false, 1560, 540],
    [600, 20, "Demo", true, 2500, 920],
  ] as const)
    expect(
      contactLayout(2, { cell, gap, title, labels, cols: 4 }),
    ).toMatchObject({ w, h })
})
test("sprite grid and packed rows match exported frame coordinates; split tiles cover all pixels", () => {
  expect(
    spriteLayout(sizes, { layout: "Uniform grid", cols: 0, gap: 2 }),
  ).toMatchObject({
    w: 326,
    h: 134,
    rects: [
      { x: 2, y: 2 },
      { x: 164, y: 2 },
    ],
  })
  expect(spriteLayout(sizes, { layout: "Packed rows", gap: 2 })).toMatchObject({
    w: 164,
    h: 236,
    rects: [
      { x: 2, y: 134 },
      { x: 2, y: 2 },
    ],
  })
  const tiles = tileLayout(160, 101, 3, 2)
  expect(tiles.map((t) => t.w)).toEqual([53, 53, 54, 53, 53, 54])
  expect(tiles.reduce((s, t) => s + t.w * t.h, 0)).toBe(16160)
})
