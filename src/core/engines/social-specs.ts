import { numeric, select, toggle, type Spec, type Field } from "../types"
const caption = [
  toggle("blank", "Keep blank lines", true),
  toggle("trim", "Trim lines", true),
  toggle("collapse", "Collapse extra spaces", true),
  toggle("move", "Move hashtags to the end"),
  select("separator", "Blank line style", ["Blank line", "Dots"]),
]
const entries: Record<string, Field[]> = {
  "caption-formatter": caption,
  "line-break-formatter": caption,
  "hashtag-formatter": [
    select("style", "Hashtag style", ["CamelCase", "lowercase", "AsTyped"]),
    numeric("max", "Maximum hashtags", 1, 100, 1, 30),
    toggle("sort", "Sort A–Z"),
  ],
  "thread-splitter": [
    numeric("limit", "Characters per post", 10, 5000, 1, 280),
    select("numbering", "Numbering", ["1/5", "(1/5)", "None"]),
  ],
}
export const socialSpecs: Spec[] = Object.entries(entries).map(
  ([id, fields]) => ({
    id,
    input: "text",
    accept: ".txt,text/plain",
    fields,
    example:
      id === "hashtag-formatter"
        ? "café culture, #Design, open source"
        : "A new idea 💡\n\nMade with care. #Design",
    note:
      id === "thread-splitter"
        ? "The limit counts grapheme clusters. Some platforms count links or characters differently."
        : id === "hashtag-formatter"
          ? "Separate phrases with a comma, semicolon or newline. You can also paste a list of #hashtags."
          : undefined,
  }),
)
