import { numeric, select, toggle, type Spec } from "../types"
export const drawIds = [
  "random-number",
  "random-color",
  "random-name",
  "random-picker",
  "dice-roller",
]
export const drawTabs = ["Numbers", "Colors", "Names", "Picker", "Dice"]
export const nameTypes = ["Full name", "First", "Last", "Username"]
export const dieSides = ["d4", "d6", "d8", "d10", "d12", "d20", "d100"]
export const drawSpecs: Spec[] = drawIds.map((id, i) => ({
  id,
  input: i === 3 ? "text" : "none",
  accept: i === 3 ? "text/*,.txt" : "",
  example: i === 3 ? "Ada\nAlan\nGrace\nLinus\nMargaret\nKen" : undefined,
  fields:
    i === 0
      ? [
          { key: "min", type: "text", label: "Min", initial: "1" },
          { key: "max", type: "text", label: "Max", initial: "100" },
          numeric("count", "How many", 1, 100000, 1, 1),
          numeric("decimals", "Decimals", 0, 10, 1, 0),
          toggle("distinct", "No duplicates"),
          toggle("sort", "Sort"),
        ]
      : i === 1
        ? [numeric("count", "How many", 1, 64, 1, 8)]
        : i === 2
          ? [
              select("type", "Name format", nameTypes),
              numeric("count", "How many", 1, 1000, 1, 10),
            ]
          : i === 3
            ? [
                numeric("count", "Pick", 1, 100000, 1, 1),
                select("action", "Action", ["Pick", "Shuffle all"]),
              ]
            : [
                numeric("count", "Dice", 1, 20, 1, 2),
                select("sides", "Sides", dieSides, "d6"),
                select("action", "Action", ["Roll", "Flip a coin"]),
              ],
}))
