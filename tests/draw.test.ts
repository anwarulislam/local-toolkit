import { test, expect } from "bun:test"
import { runTool } from "../src/core"
import { describeColor } from "../src/core/engines/draw"
test("draws across an entire unique sorted range with decimal precision", async () => {
  expect(
    (
      await runTool("random-number", "", {
        min: "-.2",
        max: ".2",
        decimals: 1,
        count: 5,
        distinct: true,
        sort: true,
      })
    ).value,
  ).toBe("-0.2, -0.1, 0.0, 0.1, 0.2")
  await expect(
    runTool("random-number", "", {
      min: "1",
      max: "2",
      distinct: true,
      count: 3,
    }),
  ).rejects.toThrow("fewer")
})
test("colors, names, picker duplicates, dice and coin", async () => {
  expect(describeColor("#BE5370")).toEqual({
    hex: "#BE5370",
    rgb: "rgb(190, 83, 112)",
    hsl: "hsl(344, 45%, 54%)",
  })
  expect(
    String((await runTool("random-color")).value).split("\n"),
  ).toHaveLength(8)
  expect(
    String(
      (await runTool("random-name", "", { type: "Username", count: 1 })).value,
    ),
  ).toMatch(/^[a-z]+_[a-z]+\d{3}$/)
  expect(
    String(
      (await runTool("random-picker", "a\nb\na\n", { action: "Shuffle all" }))
        .value,
    )
      .split("\n")
      .sort(),
  ).toEqual(["a", "a", "b"])
  const r = await runTool("dice-roller", "", { sides: "d20", count: 20 }),
    a = String(r.value).split("\n").map(Number)
  expect(a.every((n) => n >= 1 && n <= 20)).toBe(true)
  expect(r.metrics?.Total).toBe(a.reduce((a, b) => a + b))
  expect(["HEADS", "TAILS"]).toContain(
    String((await runTool("dice-roller", "", { action: "Flip a coin" })).value),
  )
})
