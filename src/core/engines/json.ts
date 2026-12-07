import {
  parseTree,
  printParseErrorCode,
  type ParseError,
  type Node,
} from "jsonc-parser"
import type { Engine } from "../types"
export const runJson: Engine = (input, options, id) => {
  const text = String(input).replace(/^\uFEFF/, "")
  const errors: ParseError[] = []
  const root = parseTree(text, errors, {
    disallowComments: true,
    allowTrailingComma: false,
  })
  if (errors.length || !root) {
    const error = errors[0],
      offset = error?.offset ?? 0
    const lines = text.slice(0, offset).split(/\r\n|\r|\n/)
    throw new Error(
      `Line ${lines.length}, column ${lines.at(-1)!.length + 1}: ${error ? printParseErrorCode(error.error) : "Expected a JSON value"}`,
    )
  }
  if (id === "json-validator")
    return {
      value: "Valid JSON",
      filename: "validation.txt",
      mime: "text/plain",
      metrics: { Root: root.type },
    }
  const indent =
    options.layout === "Compact"
      ? ""
      : options.indent === "Tab"
        ? "\t"
        : options.indent === "4 spaces"
          ? "    "
          : "  "
  function emit(n: Node, depth: number): string {
    if (depth > 512)
      throw new Error("JSON nesting exceeds the supported depth of 512")
    if (n.type !== "object" && n.type !== "array")
      return text.slice(n.offset, n.offset + n.length)
    let children = [...(n.children ?? [])]
    if (options.sort && n.type === "object")
      children = children.sort((a, b) => {
        const l = a.children![0].value as string,
          r = b.children![0].value as string
        return l < r ? -1 : l > r ? 1 : 0
      })
    const [open, close] = n.type === "object" ? ["{", "}"] : ["[", "]"]
    const parts = children.map((c) =>
      c.type === "property"
        ? emit(c.children![0], depth + 1) +
          (indent ? ": " : ":") +
          emit(c.children![1], depth + 1)
        : emit(c, depth + 1),
    )
    return parts.length && indent
      ? open +
          "\n" +
          indent.repeat(depth + 1) +
          parts.join(",\n" + indent.repeat(depth + 1)) +
          "\n" +
          indent.repeat(depth) +
          close
      : open + parts.join(",") + close
  }
  return {
    value: emit(root, 0),
    filename: "result.json",
    mime: "application/json",
    metrics: { Root: root.type },
  }
}
