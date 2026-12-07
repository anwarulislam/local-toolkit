import type { Engine, Result, Options } from "../types"
import { dialects } from "./source-format-specs"
const output = (
  value: string,
  ext: string,
  mime: string,
  status: string,
): Result => ({ value, filename: "result." + ext, mime, metrics: { status } })
export function compactSql(s: string) {
  const parts =
    s.match(
      /(?:\$(\w*)\$[\s\S]*?\$\1\$)|(?:'(?:''|\\[\s\S]|[^'])*')|(?:"(?:""|\\[\s\S]|[^"])*")|(?:`(?:``|\\[\s\S]|[^`])*`)|(?:\[(?:\]\]|[^\]])*\])|(?:--[^\r\n]*)|(?:\/\*[\s\S]*?\*\/)|(?:\s+)|(?:[\p{L}\p{N}_$]+)|./gu,
    ) || []
  let out = "",
    space = false,
    prev = ""
  for (const v of parts) {
    if (/^\s+$/.test(v)) {
      space = true
      continue
    }
    if (
      space &&
      out &&
      !out.endsWith("\n") &&
      (!/^[,;)=]/.test(v) || (v === "=" && /[!<>=~|&+*%/-]$/.test(out))) &&
      (!/[,(=]$/.test(out) || (prev === "=" && /^[!<>=~|&+*%/-]/.test(v))) &&
      !(prev === ")" && /^[a-z]/i.test(v))
    )
      out += " "
    out += v
    if (v.startsWith("--")) out += "\n"
    space = false
    prev = v
  }
  return out.trim()
}
async function sql(s: string, o: Options) {
  if (!s.trim()) return output("", "sql", "text/plain", "Paste SQL to format")
  const { format } = await import("sql-formatter"),
    value =
      o.mode === "Minify"
        ? compactSql(s)
        : format(s, {
            language: dialects[
              String(o.dialect)
            ] as import("sql-formatter").SqlLanguage,
            keywordCase:
              o.keyword === "UPPER"
                ? "upper"
                : o.keyword === "lower"
                  ? "lower"
                  : "preserve",
            tabWidth: Number(o.width),
            useTabs: !!o.tabs,
            denseOperators: !!o.dense,
          })
  return output(
    value,
    "sql",
    "text/plain",
    value.split("\n").length + " lines of SQL",
  )
}
async function yaml(s: string, o: Options) {
  const YAML = await import("yaml"),
    width = Number(o.indent),
    docs =
      o.mode === "JSON → YAML"
        ? [JSON.parse(s)]
        : YAML.parseAllDocuments(s).map((d) => {
            if (d.errors.length) throw new Error(d.errors[0].message)
            return d.toJS({ maxAliasCount: 100 })
          })
  const toJson = o.mode === "YAML → JSON",
    value = toJson
      ? JSON.stringify(docs.length === 1 ? docs[0] : docs, null, width)
      : docs
          .map((d) =>
            YAML.stringify(d, {
              indent: width,
              sortMapEntries: !!o.sort,
              lineWidth: 0,
            }),
          )
          .join("---\n")
  return output(
    value,
    toJson ? "json" : "yaml",
    toJson ? "application/json" : "application/yaml",
    "Valid · " + docs.length + " document" + (docs.length === 1 ? "" : "s"),
  )
}
async function xml(s: string, o: Options) {
  const { SaxesParser } = await import("saxes"),
    p = new SaxesParser({ xmlns: true })
  let depth = 0,
    max = 0,
    elements = 0
  p.on("opentag", () => {
    elements++
    max = Math.max(max, ++depth)
  })
  p.on("closetag", () => depth--)
  p.write(s).close()
  const { default: format } = await import("xml-formatter"),
    value =
      o.mode === "Validate"
        ? "✓ Well-formed XML"
        : o.mode === "Minify"
          ? format.minify(s, { collapseContent: true, throwOnFailure: true })
          : format(s, {
              indentation:
                o.indent === "Tab" ? "\t" : " ".repeat(Number(o.indent)),
              collapseContent: true,
              lineSeparator: "\n",
              throwOnFailure: true,
            })
  return output(
    value,
    o.mode === "Validate" ? "txt" : "xml",
    o.mode === "Validate" ? "text/plain" : "application/xml",
    `Well-formed · ${elements} elements · depth ${max}`,
  )
}
export const runSourceFormat: Engine = async (input, o, id) => {
  const s = String(input)
  if (id.startsWith("sql")) return sql(s, o)
  if (id.startsWith("yaml")) return yaml(s, o)
  if (id.startsWith("xml")) return xml(s, o)
  const min = o.mode === "Minify",
    tab = o.indent === "Tab" ? "\t" : " ".repeat(Number(o.indent)),
    css = o.language === "CSS",
    value = css
      ? await (await import("./source-markup")).formatCss(s, min, tab)
      : await (await import("./source-markup")).formatHtml(s, min, tab),
    a = new Blob([s]).size,
    b = new Blob([value]).size
  return output(
    value,
    css ? "css" : "html",
    css ? "text/css" : "text/html",
    a +
      " → " +
      b +
      " bytes" +
      (min && a ? " (" + Math.round((b / a - 1) * 100) + "%)" : ""),
  )
}
