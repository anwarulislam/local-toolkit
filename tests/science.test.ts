import { test, expect } from "bun:test"
import { runTool } from "../src/core"
test("scientific keypad supports precedence, angle modes, factorials, memory and percentages", async () => {
  const calc = async (s: string) =>
    Number((await runTool("scientific-calculator-pro", s)).value)
  expect(await calc("sin(30)+2^3")).toBe(8.5)
  expect(await calc("50+10%")).toBe(55)
  expect(await calc("5 nCr 2")).toBe(10)
  expect(await calc("4!")).toBe(24)
  expect(
    (await runTool("scientific-calculator", "M+Ans", { memory: "3", ans: "2" }))
      .value,
  ).toBe("5")
  await expect(calc("a=5")).rejects.toThrow()
})
test("affine temperature, binary data and imperial length conversion", async () => {
  for (const [category, from, to, input, out] of [
    ["Temperature", "f", "c", "32", "0"],
    ["Data", "KiB", "B", "2", "2048"],
    ["Length", "in", "cm", "1", "2.54"],
  ])
    expect(
      Number(
        (await runTool("unit-converter", input, { category, from, to })).value,
      ),
    ).toBeCloseTo(+out, 8)
})
