import { select, type Spec, type Field } from "../types"
export type WorksheetField = {
  key: string
  label: string
  initial: string
  unit?: string
  kind?: "list" | "select" | "duration"
  choices?: string[]
  range?: [number, number, number]
}
type Sheet = { inputs: WorksheetField[]; note?: string }
const n = (
  key: string,
  label: string,
  initial: string,
  unit?: string,
  range?: [number, number, number],
): WorksheetField => ({ key, label, initial, unit, range })
const list = (key: string, label: string, initial: string): WorksheetField => ({
  key,
  label,
  initial,
  kind: "list",
})
const menu = (
  key: string,
  label: string,
  choices: string[],
): WorksheetField => ({
  key,
  label,
  choices,
  initial: choices[0],
  kind: "select",
})
const ratio = {
  inputs: [
    n("a", "A", "1920"),
    n("b", "B", "1080"),
    n("c", "C", "1280"),
    n("d", "D", ""),
  ],
  note: "Leave C or D empty to solve for the missing value.",
}
export const worksheets: Record<string, Sheet> = {
  "simple-interest": {
    inputs: [
      n("principal", "Principal", "10000"),
      n("rate", "Annual rate", "6", "%"),
      n("years", "Time", "5", "years"),
    ],
    note: "Interest = principal × annual rate × years",
  },
  "sip-calculator": {
    inputs: [
      n("monthly", "Monthly investment", "500"),
      n("rate", "Expected annual return", "12", "%"),
      n("years", "Duration", "10", "years"),
    ],
    note: "Assumes monthly contributions at the start of each month.",
  },
  "inflation-calculator": {
    inputs: [
      n("amount", "Amount today", "1000"),
      n("rate", "Annual inflation", "3", "%"),
      n("years", "Years", "10"),
    ],
    note: "Future cost = amount × (1 + inflation rate)ʸᵉᵃʳˢ",
  },
  "savings-goal": {
    inputs: [
      n("goal", "Goal", "20000"),
      n("saved", "Saved so far", "2500"),
      n("monthly", "Monthly saving", "600"),
      n("rate", "Annual interest", "4", "%"),
    ],
  },
  "cagr-calculator": {
    inputs: [
      n("start", "Starting value", "10000"),
      n("end", "Ending value", "25000"),
      n("years", "Period", "6", "years"),
    ],
    note: "CAGR = (ending value ÷ starting value)^(1 ÷ years) − 1",
  },
  "rule-of-72": {
    inputs: [n("rate", "Annual return", "8", "%")],
    note: "Approximate doubling time = 72 ÷ annual percentage return",
  },
  "freelance-rate-calculator": {
    inputs: [
      n("income", "Desired yearly take-home", "60000"),
      n("cost", "Yearly business costs", "6000"),
      n("tax", "Tax rate", "25", "%", [0, 99, 1]),
      n("hours", "Billable hours per week", "25"),
      n("off", "Weeks off per year", "6", "", [0, 51, 1]),
    ],
    note: "Hourly rate = (income before tax + costs) ÷ annual billable hours",
  },
  "fuel-cost-calculator": {
    inputs: [
      menu("units", "Units", [
        "km · L/100 km",
        "miles · MPG (US)",
        "miles · MPG (UK)",
      ]),
      n("distance", "Trip distance", "350"),
      n("economy", "Fuel economy", "6.5"),
      n("price", "Fuel price per litre / gallon", "1.80"),
      n("people", "Split between", "1", "people"),
    ],
  },
  "electricity-cost-calculator": {
    inputs: [
      n("power", "Power", "150", "W"),
      n("hours", "Use per day", "5", "hours", [0, 24, 0.25]),
      n("price", "Price per kWh", "0.28"),
    ],
    note: "Energy in kWh = watts × hours ÷ 1,000",
  },
  "revenue-calculator": {
    inputs: [
      n("units", "Units sold", "1200"),
      n("price", "Price per unit", "29"),
      n("discount", "Average discount", "0", "%", [0, 100, 1]),
      n("growth", "Monthly growth (projection)", "5", "%"),
      n("months", "Project over", "12", "months"),
    ],
    note: "Monthly revenue compounds from the discounted sales total.",
  },
  "salary-calculator": {
    inputs: [
      menu("known", "I know my", ["Hourly rate", "Annual salary"]),
      n("amount", "Amount", "35"),
      n("hours", "Hours per week", "40"),
      n("weeks", "Paid weeks per year", "52"),
    ],
    note: "Annual pay = hourly rate × paid hours per week × paid weeks per year",
  },
  "average-calculator": {
    inputs: [list("values", "Numbers", "12, 18, 7, 22, 15")],
    note: "Separate values with commas, spaces, or new lines.",
  },
  "weighted-average": {
    inputs: [
      list("values", "Values", "90, 75, 82"),
      list("weights", "Weights", "0.5, 0.2, 0.3"),
    ],
    note: "Weighted average = Σ(value × weight) ÷ Σ(weight)",
  },
  "gcd-lcm": { inputs: [list("values", "Whole numbers", "24, 36, 60")] },
  "quadratic-solver": {
    inputs: [n("a", "a", "1"), n("b", "b", "-3"), n("c", "c", "2")],
    note: "x = (−b ± √(b² − 4ac)) ÷ 2a",
  },
  "factorial-calculator": { inputs: [n("n", "n", "20")] },
  "ratio-calculator": ratio,
  "proportion-calculator": ratio,
  "golden-ratio": {
    inputs: [n("size", "Size", "960", "px")],
    note: "φ = (1 + √5) ÷ 2",
  },
  "grid-calculator": {
    inputs: [n("size", "Value", "37", "px"), n("base", "Grid base", "8", "px")],
    note: "Find the nearest multiple of the grid base.",
  },
  "pace-calculator": {
    inputs: [
      n("distance", "Distance", "10", "km"),
      { key: "time", label: "Time", initial: "55:30", kind: "duration" },
    ],
    note: "Enter time as h:mm:ss or mm:ss.",
  },
}
export const worksheetSpecs: Spec[] = Object.entries(worksheets).map(
  ([id, s]) => ({
    id,
    input: "none",
    accept: "",
    fields: s.inputs.map((f) =>
      f.choices
        ? select(f.key, f.label, f.choices)
        : ({
            type: "text",
            key: f.key,
            label: f.label,
            initial: f.initial,
          } as Field),
    ),
  }),
)
