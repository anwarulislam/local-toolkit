import { select, type Spec } from "../types"
export const archiveSpecs: Spec[] = [
  {
    id: "zip-tool",
    input: "file",
    accept: ".zip,application/zip",
    fields: [
      select("output", "Output", ["ZIP", "File", "List"]),
      {
        key: "entries",
        label: "Selected entry indices (JSON array, empty for all)",
        type: "text",
        initial: "",
      },
    ],
  },
]
