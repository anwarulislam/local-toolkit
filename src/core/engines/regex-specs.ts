import { toggle, select, type Spec, type Field } from "../types"
export const patterns = [
  ["Email address", "[\\w.+-]+@[\\w-]+\\.[\\w.-]+", "g"],
  ["URL", "https?:\\/\\/[^\\s/$.?#].[^\\s]*", "gi"],
  [
    "Phone (international)",
    "\\+?\\d{1,3}[\\s.-]?\\(?\\d{2,4}\\)?[\\s.-]?\\d{3,4}[\\s.-]?\\d{3,4}",
    "g",
  ],
  [
    "ISO date (YYYY-MM-DD)",
    "\\b(\\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\\d|3[01])\\b",
    "g",
  ],
  ["Time (24h HH:MM)", "\\b([01]\\d|2[0-3]):([0-5]\\d)\\b", "g"],
  [
    "IPv4 address",
    "\\b(?:(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\b",
    "g",
  ],
  ["Hex color", "#(?:[0-9a-fA-F]{3}){1,2}\\b", "g"],
  [
    "UUID",
    "\\b[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\\b",
    "gi",
  ],
  ["Slug", "^[a-z0-9]+(?:-[a-z0-9]+)*$", "gm"],
  [
    "Strong password",
    "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^\\w\\s]).{12,}$",
    "gm",
  ],
  ["Hashtag", "(?<![\\w#])#[\\p{L}\\p{N}_]+", "gu"],
  ["Duplicate words", "\\b(\\w+)\\s+\\1\\b", "gi"],
  ["Trailing whitespace", "[ \\t]+$", "gm"],
  ["HTML tag", "<\\/?([a-z][a-z0-9]*)\\b[^>]*>", "gi"],
  [
    "Semantic version",
    "\\bv?(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:-([\\w.-]+))?\\b",
    "g",
  ],
  ["Credit card (digits)", "\\b(?:\\d[ -]?){13,16}\\b", "g"],
]
const samples: Record<string, string> = {
  "regex-tester":
    "Contact: ada@example.com, grace.hopper@navy.mil\nOrders: #1042 on 2026-03-14, #1043 on 2026-04-02\nVisit https://example.org/docs?id=7 for details.",
  "regex-library":
    "Contact: ada@example.com, grace.hopper@navy.mil\nOrders: #1042 on 2026-03-14, #1043 on 2026-04-02\nVisit https://example.org/docs?id=7 for details.",
  "regex-splitter": "apples, pears;bananas  |  kiwis,plums",
  "regex-match-extractor":
    "Orders #1042 on 2026-03-14 and #1043 on 2026-04-02; refund #990 on 2026-04-09.",
}
const field = (key: string, label: string, initial: string): Field => ({
  type: "text",
  key,
  label,
  initial,
})
export const captures = ["Whole match", "Group 1", "Group 2"]
export const regexSpecs: Spec[] = Object.entries(samples).map(
  ([id, example]) => {
    const split = id === "regex-splitter",
      extract = id === "regex-match-extractor"
    return {
      id,
      example,
      input: "text",
      accept: "text/*,.txt",
      fields: [
        field(
          "pattern",
          "Pattern",
          split
            ? String.raw`\s*[,;|]\s*`
            : extract
              ? String.raw`#(\d+) on (\d{4}-\d{2}-\d{2})`
              : String.raw`([\w.]+)@([\w.]+\.\w+)`,
        ),
        field("flags", "Flags", "g"),
        ...(split
          ? [toggle("drop", "Drop empty parts", true)]
          : extract
            ? [
                select("capture", "Capture", captures),
                toggle("unique", "Unique only"),
              ]
            : [
                toggle("replace", "Replace"),
                field("replacement", "Replacement", "<$1 at $2>"),
              ]),
      ],
    }
  },
)
