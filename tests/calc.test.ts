import { expect, test } from "bun:test"
import { runTool } from "../src/core"
import { formulas } from "../src/core/engines/calc-specs"
test("calculator reference examples use decimal arithmetic", async () => {
  const fixtures = [
    "40 %",
    "25 %",
    "100",
    "25 %",
    "4 ×",
    "5 %",
    "2 %",
    "5",
    "0.5",
    "30",
    "25 %",
    "40",
    "12",
    "1.5",
    "120",
    "30",
    "1.5 rem",
    "300 dpi",
    "1024",
    "3",
    "2",
  ]
  expect(fixtures.length).toBe(Object.keys(formulas).length)
  for (const [i, id] of Object.keys(formulas).entries())
    expect((await runTool(id)).value).toBe(fixtures[i])
  expect((await runTool("break-even-calculator")).value).toBe("250 units")
  await expect(runTool("cpc-calculator", "", { b: "0" })).rejects.toThrow(
    "undefined",
  )
})
test("affine temperature, binary units and contrast thresholds", async () => {
  for (const [id, from, to, value, want] of [
    ["temperature-converter", "°C", "°F", "-40", "-40 °F"],
    ["bytes-converter", "KiB", "B", "1", "1024 B"],
    ["length-converter", "in", "mm", "1", "25.4 mm"],
    ["speed-converter", "km/h", "m/s", "36", "10 m/s"],
    ["weight-converter", "lb", "kg", "1", "0.45359237 kg"],
    ["area-converter", "ha", "m²", "1", "10000 m²"],
    ["volume-converter", "L", "mL", "1", "1000 mL"],
  ])
    expect((await runTool(id, "", { from, to, value })).value).toBe(want)
  expect((await runTool("contrast-checker")).value).toBe("21.00:1")
  expect(
    (
      await runTool("contrast-checker", "", {
        foreground: "#fff",
        background: "#fff",
      })
    ).metrics?.["AA normal text"],
  ).toBe("Fail")
})
