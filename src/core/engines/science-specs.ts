import { select, numeric, type Spec, type Field } from "../types"
import { unitData } from "./unit-data"
const text = (key: string, label: string, initial: string): Field => ({
  key,
  label,
  initial,
  type: "text",
})
export const scienceSpecs: Spec[] = [
  ...["scientific-calculator", "scientific-calculator-pro"].map((id): Spec => ({
    id,
    input: "text",
    accept: "text/plain",
    fields: [
      select(
        "angle",
        "Angle mode",
        id.endsWith("pro") ? ["DEG", "RAD", "GRAD"] : ["DEG", "RAD"],
      ),
      select("display", "Display", ["Norm", "Fix", "Sci", "Eng"]),
      numeric("precision", "Decimals", 0, 12, 1, 4),
      text("ans", "Previous answer", "0"),
      text("memory", "Memory", "0"),
    ],
  })),
  {
    id: "unit-converter",
    input: "text",
    accept: "text/plain",
    example: "1",
    fields: [
      select("category", "Category", Object.keys(unitData)),
      text("from", "From", "m"),
      text("to", "To", "ft"),
    ],
  },
]
