import { select, type Spec } from "../types"
export const families: Record<string, string[]> = {
  "http-status": ["All", "1xx", "2xx", "3xx", "4xx", "5xx"],
  "http-headers-reference": [
    "All",
    "Request",
    "Caching",
    "General",
    "Response",
    "Representation",
    "Security",
    "CORS",
    "Proxy",
  ],
  "ascii-table": ["All", "Control", "Letters", "Symbols", "Digits"],
}
export const referenceSpecs: Spec[] = [
  ...Object.entries(families).map(([id, v]): Spec => ({
    id,
    input: "text",
    accept: "text/plain",
    fields: [select("filter", "Category", v)],
  })),
  {
    id: "unicode-inspector",
    input: "text",
    example: "Hello ✓ Local Toolkit",
    accept: "text/*,.txt",
    fields: [],
  },
  {
    id: "mime-lookup",
    input: "optional-file",
    accept: "*/*",
    fields: [
      {
        key: "query",
        label: "Search by extension or MIME type",
        type: "text",
        initial: "",
      },
    ],
  },
]
