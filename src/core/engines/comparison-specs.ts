import { select, toggle, type Spec } from "../types"
export const comparisonSpecs: Spec[] = [
  "diff-checker",
  "text-diff",
  "markdown-diff",
  "json-diff",
].map((id) => ({
  id,
  input: "text",
  accept:
    ".txt,.md,.json,.js,.ts,.css,.html,.yaml,.xml,text/*,application/json",
  fields: [
    { type: "text", key: "modified", label: "Modified text", initial: "" },
    select(
      "mode",
      "Compare as",
      ["Text / code", "JSON (semantic)"],
      id === "json-diff" ? "JSON (semantic)" : "Text / code",
    ),
    toggle("ignoreWhitespace", "Ignore whitespace"),
    toggle("ignoreCase", "Ignore case"),
    select("format", "Output", ["Patch", "Report"]),
  ],
}))
