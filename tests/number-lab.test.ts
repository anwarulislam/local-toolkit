import { expect, test } from "bun:test"
import { runTool } from "../src/core"
import { statisticsExample } from "../src/core/engines/number-lab-specs"
test("descriptive statistics use sample and population variance and linear percentiles", async () => {
  const r = await runTool("statistics-calculator", statisticsExample)
  expect(r.metrics?.Mean).toBe("30.357143")
  expect(r.metrics?.["Standard deviation"]).toBe("17.077232")
  expect(r.metrics?.Percentiles).toBe("P10 21.6 · P90 32.7")
  expect(r.metrics?.["Skewness · CV"]).toBe("3.012 · 54.2%")
  const o = await runTool("percentile-calculator", "1 2 3 4 100")
  expect(o.metrics?.Quartiles).toBe("2 · 4")
  expect(o.metrics?.["Outliers (1.5 × IQR)"]).toBe("100")
})
test("exact fractions, factors and big-integer bases", async () => {
  expect(
    (await runTool("fraction-calculator", "3/4", { second: "2/3" })).metrics
      ?.Result,
  ).toBe("17/12")
  expect(
    (
      await runTool("fraction-calculator", "-1 1/2", {
        second: "2/3",
        operation: "×",
      })
    ).metrics?.Result,
  ).toBe("-1")
  expect(
    (await runTool("prime-checker", "360")).metrics?.["Prime factorization"],
  ).toBe("2 × 2 × 2 × 3 × 3 × 5")
  expect(
    (await runTool("number-base-converter", "ffffffffffffffff", { base: 16 }))
      .metrics?.Decimal,
  ).toBe("18446744073709551615")
  expect((await runTool("roman-numerals", "mcmxciv")).metrics?.Number).toBe(
    "1994",
  )
  await expect(runTool("roman-numerals", "IIII")).rejects.toThrow(
    "Roman numeral",
  )
})
test("words, ordinals and rounded minor units", async () => {
  expect((await runTool("number-to-words", "1000001")).metrics?.Ordinal).toBe(
    "one million first",
  )
  expect(
    (await runTool("number-to-words", "1001.01", { british: true })).metrics?.[
      "In words"
    ],
  ).toBe("one thousand and one point zero one")
  expect(
    (await runTool("amount-in-words", "-1234.567", { currency: "JPY" }))
      .metrics?.["Amount in words"],
  ).toBe(
    "Minus One thousand two hundred thirty-four yen and 57/100 (fifty-seven sen)",
  )
})
