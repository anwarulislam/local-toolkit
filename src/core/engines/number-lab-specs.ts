import { numeric, select, toggle, type Spec } from "../types"
export const statIds = [
  "statistics-calculator",
  "standard-deviation",
  "percentile-calculator",
]
export const numeralIds = [
  "number-base-converter",
  "roman-numerals",
  "number-to-words",
  "amount-in-words",
]
export const statisticsExample =
  "23, 29, 20, 32, 23, 21, 33, 25, 27, 23, 31, 26, 24, 88"
export const currencies = ["USD", "EUR", "GBP", "INR", "AUD", "JPY"]
export const baseName = (b: number) =>
  ({
    2: "Binary",
    8: "Octal",
    10: "Decimal",
    16: "Hexadecimal",
    32: "Base 32 (digits 0-9a-v)",
  })[b] || "Base " + b
export const numberLabSpecs: Spec[] = [
  ...statIds,
  ...numeralIds,
  "prime-checker",
  "fraction-calculator",
].map((id) => ({
  id,
  input: "text",
  accept: "text/*,.txt",
  example: statIds.includes(id)
    ? statisticsExample
    : id === "number-base-converter"
      ? "255"
      : id === "roman-numerals"
        ? "2024"
        : id === "prime-checker"
          ? "97"
          : id === "fraction-calculator"
            ? "3/4"
            : "1234.56",
  fields:
    id === "number-base-converter"
      ? [
          numeric("base", "From base", 2, 36, 1, 10),
          numeric("target", "Custom base", 2, 36, 1, 5),
        ]
      : id.endsWith("-words")
        ? [
            select(
              "mode",
              "Output",
              ["Words", "Cheque / invoice"],
              id === "amount-in-words" ? "Cheque / invoice" : "Words",
            ),
            select("currency", "Currency", currencies),
            toggle("british", "British “and”"),
          ]
        : id === "fraction-calculator"
          ? [
              select("operation", "Operation", ["+", "−", "×", "÷"]),
              {
                type: "text",
                key: "second",
                label: "Second fraction",
                initial: "2/3",
              },
            ]
          : [],
}))
