import { numeric, select, toggle, type Spec, type Field } from "../types"
export const caseIds = [
  "camel-case",
  "pascal-case",
  "snake-case",
  "kebab-case",
  "constant-case",
  "dot-case",
  "path-case",
  "lowercase",
  "uppercase",
  "title-case",
  "sentence-case",
]
export const metricIds = [
  "text-analyzer",
  "word-counter",
  "character-counter",
  "line-counter",
  "paragraph-counter",
  "sentence-counter",
  "reading-time",
]
const ids = [
  ...caseIds,
  "case-converter",
  "slug-generator",
  ...metricIds,
  "remove-duplicate-lines",
  "sort-lines",
  "reverse-lines",
  "remove-empty-lines",
  "trim-whitespace",
  "remove-extra-spaces",
  "line-numbers",
  "whitespace-visualizer",
  "find-replace",
  "extract-emails",
  "extract-urls",
  "extract-mentions",
  "extract-hashtags",
  "extract-numbers",
  "duplicate-word-finder",
]
export const textSpecs: Spec[] = ids.map((id) => {
  const fields: Field[] =
    id === "case-converter"
      ? [select("style", "Letter case", caseIds)]
      : id === "sort-lines"
        ? [
            select("order", "Ordering", ["Alphabetical", "Natural", "Length"]),
            toggle("descending", "Descending"),
          ]
        : id === "find-replace"
          ? [
              {
                key: "find",
                label: "Find literal text",
                type: "text",
                initial: "hello",
              },
              {
                key: "replacement",
                label: "Replacement",
                type: "text",
                initial: "hi",
              },
            ]
          : id === "reading-time" ||
              id === "text-analyzer" ||
              id === "word-counter"
            ? [numeric("wpm", "Words per minute", 1, 2000, 1, 200)]
            : []
  return {
    id,
    fields,
    input: "text",
    accept: ".txt,.md,text/plain",
    example:
      "Hello from Dhaka.\nHello from London.\nContact ada@example.org or visit https://example.org.\n#toolkit @ada",
  }
})
