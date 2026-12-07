import Papa from "papaparse"
import { stringify } from "yaml"
import type { Engine } from "../types"
type J = null | string | number | boolean | J[] | { [k: string]: J }
const type = (v: J) =>
  v === null
    ? "null"
    : Array.isArray(v)
      ? "array"
      : Number.isInteger(v)
        ? "integer"
        : typeof v
function schema(values: J[], level = 0): object {
  if (level > 90) throw new Error("Document nesting exceeds 90 levels.")
  if (!values.length) return {}
  const groups = new Map<string, J[]>()
  for (const v of values) {
    const t = type(v),
      a = groups.get(t)
    if (a) a.push(v)
    else groups.set(t, [v])
  }
  if (groups.has("integer") && groups.has("number")) {
    groups.set("number", [...groups.get("number")!, ...groups.get("integer")!])
    groups.delete("integer")
  }
  const result = [...groups].map(([t, ls]) => {
    if (t === "array")
      return { type: t, items: schema((ls as J[][]).flat(), level + 1) }
    if (t === "object") {
      const objs = ls as Record<string, J>[],
        keys = [...new Set(objs.flatMap((v) => Object.keys(v)))],
        required = keys.filter((k) => objs.every((v) => Object.hasOwn(v, k)))
      return {
        type: t,
        properties: Object.fromEntries(
          keys.map((k) => [
            k,
            schema(
              objs.filter((v) => Object.hasOwn(v, k)).map((v) => v[k]),
              level + 1,
            ),
          ]),
        ),
        ...(required.length ? { required } : {}),
      }
    }
    return { type: t }
  })
  return result.length === 1 ? result[0] : { anyOf: result }
}
export const runJsonStudio: Engine = (input, o) => {
  const s = String(input).trim()
  if (!s) throw new Error("Paste, type or open JSON.")
  const v: J = o.lines
      ? s
          .split(/\r?\n/)
          .filter((x) => x.trim())
          .map((x) => JSON.parse(x))
      : JSON.parse(s),
    keys = new Set<string>()
  let depth = 0,
    nkeys = 0,
    objects = 0,
    arrays = 0,
    leaves = 0
  function walk(x: J, d: number): J {
    if (d > 90) throw new Error("Document nesting exceeds 90 levels.")
    depth = Math.max(d, depth)
    if (Array.isArray(x)) {
      arrays++
      return x.map((r) => walk(r, d + 1))
    }
    if (x && typeof x === "object") {
      objects++
      const names = Object.keys(x)
      nkeys += names.length
      if (o.sort) names.sort()
      return Object.fromEntries(
        names.map((k) => {
          keys.add(k)
          return [k, walk(x[k], d + 1)]
        }),
      )
    }
    leaves++
    return x
  }
  const data = walk(v, 1),
    indent = o.minify
      ? 0
      : o.indent === "Tab"
        ? "\t"
        : o.indent === "4 spaces"
          ? 4
          : 2,
    format = (x: J) => JSON.stringify(x, null, indent),
    raw =
      o.lines && Array.isArray(data)
        ? data.map((x) => JSON.stringify(x)).join("\n")
        : format(data)
  let value = raw,
    mime = "application/json",
    ext = "json",
    columns: string[] = [],
    preview: Record<string, J>[] = []
  if (o.view === "Schema")
    value = JSON.stringify(
      {
        $schema: "https://json-schema.org/draft/2020-12/schema",
        ...schema([data]),
      },
      null,
      indent,
    )
  if (o.view === "YAML") {
    value = stringify(data)
    mime = "text/yaml"
    ext = "yaml"
  }
  if (o.view === "Table" || o.view === "CSV") {
    const rows = (Array.isArray(data) ? data : [data]).map((x) =>
      x && typeof x === "object" && !Array.isArray(x) ? x : { value: x },
    )
    columns = [...new Set(rows.flatMap((x) => Object.keys(x)))]
    preview = rows.slice(0, 500)
    if (o.view === "CSV") {
      value = Papa.unparse(
        {
          fields: columns,
          data: rows.map((r) =>
            columns.map((k) =>
              !Object.hasOwn(r, k) || r[k] === null
                ? ""
                : typeof r[k] === "object"
                  ? JSON.stringify(r[k])
                  : r[k],
            ),
          ),
        },
        { newline: "\n", escapeFormulae: true },
      )
      mime = "text/csv"
      ext = "csv"
    }
  }
  return {
    value,
    mime,
    filename: "document." + ext,
    metrics: {
      bytes: new TextEncoder().encode(String(input)).length,
      depth,
      keys: nkeys,
      unique: keys.size,
      objects,
      arrays,
      values: leaves,
      columns: JSON.stringify(columns),
      rows: JSON.stringify(preview),
      raw,
      status:
        "Valid JSON · " + new TextEncoder().encode(String(input)).length + " B",
    },
  }
}
