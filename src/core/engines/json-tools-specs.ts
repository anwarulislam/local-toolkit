import { select, type Spec } from "../types"
export const transformNames = [
  "Minify",
  "Sort keys",
  "Flatten",
  "Unflatten",
  "Escape as string",
  "Unescape string",
  "JSONPath query",
  "To TypeScript",
]
export const jsonRoutes: Record<string, string> = {
  "json-flatten": "Flatten",
  "json-unflatten": "Unflatten",
  "json-escape": "Escape as string",
  "json-unescape": "Unescape string",
  "json-path": "JSONPath query",
  "json-to-typescript": "To TypeScript",
  "json-minifier": "Minify",
  "json-sort-keys": "Sort keys",
}
const sample = {
  store: {
    name: "Corner Books",
    open: true,
    book: [
      { title: "Sayings of the Century", author: "Nigel Rees", price: 8.95 },
      {
        title: "Moby Dick",
        author: "Herman Melville",
        price: 8.99,
        isbn: "0-553-21311-3",
      },
      {
        title: "The Lord of the Rings",
        author: "J. R. R. Tolkien",
        price: 22.99,
        isbn: "0-395-19395-8",
      },
    ],
  },
}
export const transformSample = (mode: string) =>
  mode === "Unflatten"
    ? JSON.stringify(
        { "user.name": "Ada", "user.langs[0]": "en", "user.langs[1]": "fr" },
        null,
        2,
      )
    : mode === "Escape as string"
      ? 'He said "hello"\nand left.'
      : mode === "Unescape string"
        ? '"Line one\\nLine \\"two\\" \\u00e9"'
        : JSON.stringify(sample, null, 2)
export const jsonToolsSpecs: Spec[] = Object.entries(jsonRoutes)
  .filter(([id]) => !["json-minifier", "json-sort-keys"].includes(id))
  .map(([id, mode]) => ({
    id,
    input: "text",
    accept: "application/json,.json,text/plain,.txt",
    example: transformSample(mode),
    fields: [
      select("operation", "Operation", transformNames, mode),
      select("separator", "Separator", [".", "_", "/"]),
      select("indent", "Indent", ["2", "4"]),
      {
        key: "path",
        label: "JSONPath",
        initial: "$.store.book[?(@.price < 10)].title",
        type: "text",
      },
    ],
  }))
