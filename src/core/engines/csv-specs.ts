import { select, toggle, type Spec, type Field } from "../types"
const delimiters = ["Comma", "Tab", "Semicolon", "Pipe"]
export const csvSpecs: Spec[] = [
  "csv-validator",
  "csv-formatter",
  "csv-delimiter-converter",
  "csv-to-tsv",
  "tsv-to-csv",
  "csv-to-json",
  "json-to-csv",
  "csv-duplicates",
  "csv-missing",
  "csv-cleaner",
  "csv-split-column",
  "csv-merge-columns",
  "csv-sort-filter",
].map((id) => {
  const fields: Field[] = []
  if (id !== "json-to-csv")
    fields.push(
      select(
        "delimiter",
        "Input delimiter",
        ["Detect", ...delimiters],
        id === "tsv-to-csv" ? "Tab" : "Detect",
      ),
    )
  if (!["csv-to-json", "csv-validator", "csv-missing"].includes(id))
    fields.push(
      select(
        "output",
        "Output delimiter",
        delimiters,
        id === "csv-to-tsv" ? "Tab" : "Comma",
      ),
      toggle("safe", "Escape spreadsheet formulas"),
    )
  if (id === "csv-cleaner")
    fields.push(
      toggle("trim", "Trim cells", true),
      toggle("dedupe", "Remove duplicate rows"),
      toggle("empty", "Remove blank rows", true),
    )
  if (
    id === "csv-split-column" ||
    id === "csv-merge-columns" ||
    id === "csv-sort-filter"
  )
    fields.push({
      key: "column",
      label: "Column name",
      type: "text",
      initial: "name",
    })
  if (id === "csv-split-column" || id === "csv-merge-columns")
    fields.push({
      key: "separator",
      label: "Cell separator",
      type: "text",
      initial: " ",
    })
  if (id === "csv-merge-columns")
    fields.push({
      key: "second",
      label: "Second column",
      type: "text",
      initial: "city",
    })
  if (id === "csv-sort-filter")
    fields.push(
      select("sort", "Sort", ["Original", "Ascending", "Descending"]),
      { key: "filter", type: "text", label: "Contains", initial: "" },
    )
  return {
    id,
    input: "text",
    accept: id === "json-to-csv" ? ".json" : ".csv,.tsv,.txt",
    fields,
    example:
      id === "json-to-csv"
        ? '[{"name":"Ada Lovelace","city":"London"}]'
        : "name,city\nAda Lovelace,London\nAna Silva,Lisbon\nAna Silva,Lisbon",
  }
})
