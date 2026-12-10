import { numeric, select, toggle, type Spec, type Field } from "../types"
export const textField = (key: string, label: string, initial = ""): Field => ({
  key,
  label,
  initial,
  type: "text",
})
export const patterns = [
  "{name}",
  "{n}-{name}",
  "photo-{n}",
  "{date}-{name}",
  "{name}-{size}",
]
export const renameSpecs: Spec[] = [
  {
    id: "batch-rename",
    input: "files",
    accept: "*/*",
    fields: [
      textField("pattern", "New name", "{name}"),
      numeric("start", "Start number", 0, 99999999, 1, 1),
      numeric("digits", "Digits", 1, 8, 1, 2),
      textField("find", "Find"),
      textField("replace", "Replace with"),
      toggle("regex", "Regular expression"),
      select("casing", "Case", ["Keep", "lower", "UPPER", "Title"]),
      select("spaces", "Spaces", ["Keep spaces", "→ -", "→ _"]),
      select("order", "Order", ["As added", "Name", "Date", "Size"]),
    ],
    sections: [
      { title: "Pattern", keys: ["pattern", "start", "digits"] },
      { title: "Find & replace in names", keys: ["find", "replace", "regex"] },
      { title: "Clean up", keys: ["casing", "spaces"] },
      { title: "Order", keys: ["order"] },
    ],
  },
]
