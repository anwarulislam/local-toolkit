import { numeric, select, toggle, type Spec, type Field } from "../types"
const f = (key: string, label: string, initial: string): Field => ({
  key,
  label,
  initial,
  type: "text",
})
export const gridViews = ["Table", "Columns", "Chart"],
  chartTypes = ["Bar", "Line", "Area", "Histogram", "Scatter", "Pie"],
  measures = ["Count", "Sum", "Average", "Min", "Max"],
  filterOps = [
    "contains",
    "equals",
    "is not",
    "starts with",
    ">",
    "≥",
    "<",
    "≤",
    "is empty",
    "is not empty",
  ],
  gridDelims: Record<string, string> = {
    Auto: "",
    Comma: ",",
    Tab: "\t",
    Semicolon: ";",
    Pipe: "|",
  },
  convertTypes = ["Number", "Integer", "Boolean", "Date (ISO)", "Text"]
export type TableOp = {
  kind: string
  column?: number
  other?: number
  value?: string
  find?: string
  regex?: boolean
  matchCase?: boolean
  whole?: boolean
}
export const gridSpecs: Spec[] = [
  "csv-studio",
  "csv-analyzer",
  "csv-chart",
].map((id) => ({
  id,
  input: "text-or-file",
  accept: "text/csv,text/tab-separated-values,.csv,.tsv",
  fields: [
    select(
      "view",
      "View",
      gridViews,
      id === "csv-chart"
        ? "Chart"
        : id === "csv-analyzer"
          ? "Columns"
          : "Table",
    ),
    select("delimiter", "Delimiter", Object.keys(gridDelims)),
    toggle("header", "First row contains headers", true),
    f("ops", "Operations", "[]"),
    f("query", "Search all columns", ""),
    f("filters", "Filters", "[]"),
    numeric("sort", "Sort column", -1, 4095, 1, -1),
    toggle("desc", "Descending"),
    select("format", "Export format", ["CSV", "TSV", "JSON"]),
    toggle("filtered", "Only rows matching search & filters"),
    numeric("page", "Page", 0, 10000000, 1, 0),
    select("chart", "Chart type", chartTypes),
    select("measure", "Measure", measures),
    numeric("x", "Group by", 0, 4095, 1, 0),
    numeric("y", "Value column", 0, 4095, 1, 1),
  ],
}))
