import { test, expect } from "bun:test"
import { runTool } from "../src/core"
import { worksheets } from "../src/core/engines/worksheet-specs"
const expected: Record<string, string> = {
  "simple-interest": "13,000.00",
  "sip-calculator": "116,169.54",
  "inflation-calculator": "1,343.92",
  "savings-goal": "2y 4m",
  "cagr-calculator": "16.50%",
  "rule-of-72": "9.006468",
  "freelance-rate-calculator": "74.78",
  "fuel-cost-calculator": "40.95",
  "electricity-cost-calculator": "0.21",
  "revenue-calculator": "34,800.00",
  "salary-calculator": "72,800.00",
  "average-calculator": "14.8",
  "weighted-average": "84.6",
  "gcd-lcm": "12",
  "quadratic-solver": "x = 2, 1",
  "factorial-calculator": "2432902008176640000",
  "ratio-calculator": "16 : 9",
  "proportion-calculator": "16 : 9",
  "golden-ratio": "593.31",
  "grid-calculator": "40px",
  "pace-calculator": "5:33 /km",
}
test("all worksheet presets reproduce the reference's initial result", async () => {
  expect(Object.keys(expected).sort()).toEqual(Object.keys(worksheets).sort())
  for (const [id, value] of Object.entries(expected))
    expect(Object.values((await runTool(id)).metrics!)[0]).toBe(value)
})
test("worksheets handle zero rates, missing values, invalid ranges and exact integers", async () => {
  expect(
    (await runTool("sip-calculator", "", { rate: "0" })).metrics?.[
      "Estimated gains"
    ],
  ).toBe("0.00")
  expect(
    (await runTool("factorial-calculator", "", { n: "0" })).metrics?.["0!"],
  ).toBe("1")
  expect(
    (await runTool("gcd-lcm", "", { values: "9007199254740993 3" })).metrics?.[
      "Greatest common divisor"
    ],
  ).toBe("3")
  expect(
    (await runTool("ratio-calculator", "", { c: "", d: "9" })).metrics?.[
      "Solved C"
    ],
  ).toBe("16")
  await expect(
    runTool("weighted-average", "", { weights: "0 0 0" }),
  ).rejects.toThrow("nonzero")
  await expect(
    runTool("electricity-cost-calculator", "", { hours: "25" }),
  ).rejects.toThrow("24")
  await expect(
    runTool("savings-goal", "", { monthly: "0", rate: "0" }),
  ).rejects.toThrow("cannot be reached")
})
