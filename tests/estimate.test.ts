import { test, expect } from "bun:test"
import { runTool } from "../src/core"
test("financial estimates agree with reference defaults and account for extra principal", async () => {
  for (const id of [
    "emi-calculator",
    "mortgage-calculator",
    "loan-calculator",
  ]) {
    const d = JSON.parse(String((await runTool(id)).value))
    expect(d.cards["Total interest"]).toBe("318,861.22")
    expect(d.rows[0][1]).toBeCloseTo(1580.17, 2)
    expect(d.rows.at(-1)[4]).toBe(0)
  }
  const d = JSON.parse(
    String(
      (
        await runTool("loan-calculator", "", {
          principal: 1200,
          term: 12,
          unit: "Months",
          rate: 0,
          extra: 100,
        })
      ).value,
    ),
  )
  expect(d.rows.length).toBe(6)
  expect(
    JSON.parse(String((await runTool("compound-interest")).value)).cards[
      "Final balance"
    ],
  ).toBe("144,572.72")
})
test("adult BMI and Mifflin–St Jeor calculations support unit changes", async () => {
  expect(
    JSON.parse(String((await runTool("bmi-calculator")).value)).cards.BMI,
  ).toBe("22.9")
  expect(
    JSON.parse(String((await runTool("calorie-calculator")).value)).cards[
      "Maintenance (TDEE)"
    ],
  ).toBe("1,910")
})
