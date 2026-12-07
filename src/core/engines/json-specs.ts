import { select, toggle, type Spec } from "../types"
export const jsonSpecs: Spec[] = [
  "json-formatter",
  "json-minifier",
  "json-validator",
  "json-sort-keys",
].map((id) => ({
  id,
  input: "text",
  accept: ".json,application/json",
  example:
    '{"city":"Dhaka","coordinates":[23.8,90.4],"population":9007199254740993}',
  fields:
    id === "json-validator"
      ? []
      : [
          select(
            "layout",
            "Layout",
            ["Expanded", "Compact"],
            id === "json-minifier" ? "Compact" : "Expanded",
          ),
          select("indent", "Indentation", ["2 spaces", "4 spaces", "Tab"]),
          toggle("sort", "Sort object keys", id === "json-sort-keys"),
        ],
}))
