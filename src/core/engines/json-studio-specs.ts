import { select, toggle, type Spec } from "../types"
export const jsonViews = ["Raw", "Tree", "Table", "Schema", "YAML", "CSV"],
  studioSample = '[\n  {"name":"Ada","qty":2},\n  {"name":"Grace","qty":3}\n]'
export const jsonStudioSpecs: Spec[] = [
  "json-studio",
  "json-viewer",
  "json-schema",
].map((id) => ({
  id,
  input: "text",
  accept: "application/json,.json,.jsonl,.ndjson",
  fields: [
    select(
      "view",
      "View",
      jsonViews,
      id === "json-viewer" ? "Tree" : id === "json-schema" ? "Schema" : "Raw",
    ),
    select("indent", "Indentation", ["2 spaces", "4 spaces", "Tab"]),
    toggle("sort", "Sort keys alphabetically"),
    toggle("lines", "JSON Lines (one value per line)"),
    toggle("minify", "Minify"),
  ],
}))
