import Papa from "papaparse"
import type { Engine, Result } from "../types"
const delimiters: Record<string, string> = {
  Detect: "",
  Comma: ",",
  Tab: "\t",
  Pipe: "|",
  Semicolon: ";",
}
export const runCsv: Engine = (input, o, id): Result => {
  let rows: string[][] = []
  if (id === "json-to-csv") {
    const data: unknown = JSON.parse(String(input))
    if (
      !Array.isArray(data) ||
      !data.length ||
      !data.every((r) => r && typeof r === "object" && !Array.isArray(r))
    )
      throw new Error("Expected a nonempty JSON array of records.")
    const keys = [...new Set(data.flatMap((r) => Object.keys(r)))]
    rows = [
      keys,
      ...data.map((r) =>
        keys.map((k) => {
          const v = Object.hasOwn(r, k) ? r[k] : null
          if (v == null) return ""
          if (
            typeof v === "number" &&
            Number.isInteger(v) &&
            !Number.isSafeInteger(v)
          )
            throw new Error(
              "Quote integers outside the safe range before converting.",
            )
          return typeof v === "object" ? JSON.stringify(v) : String(v)
        }),
      ),
    ]
  } else {
    const raw = String(input)
      .replace(/^\uFEFF/, "")
      .replace(/(?:\r\n|\r|\n)$/, "")
    if (!raw) throw new Error("Provide a header row and optional data rows.")
    const parsed = Papa.parse<string[]>(raw, {
      delimiter: delimiters[String(o.delimiter)],
      skipEmptyLines: false,
    })
    const error = parsed.errors.find((e) => e.code !== "UndetectableDelimiter")
    if (error)
      throw new Error(`Record ${(error.row ?? 0) + 1}: ${error.message}`)
    rows = parsed.data
  }
  const header = rows[0]
  let body = rows.slice(1)
  if (id === "csv-cleaner" && o.empty)
    body = body.filter((r) => r.some((v) => v.trim() !== ""))
  const bad = body.findIndex((r) => r.length !== header.length)
  if (bad >= 0)
    throw new Error(
      `Record ${bad + 2} has ${body[bad].length} columns. Expected ${header.length}.`,
    )
  const metrics = { Rows: body.length, Columns: header.length }
  if (id === "csv-validator")
    return {
      value: "Valid tabular data",
      metrics,
      mime: "text/plain",
      filename: "validation.txt",
    }
  if (id === "csv-to-json") {
    if (new Set(header).size !== header.length || header.includes(""))
      throw new Error("JSON records require unique, nonempty headers.")
    return {
      value: JSON.stringify(
        body.map((r) => Object.fromEntries(header.map((k, i) => [k, r[i]]))),
        null,
        2,
      ),
      filename: "rows.json",
      mime: "application/json",
      metrics,
    }
  }
  if (id === "csv-missing")
    return {
      value: JSON.stringify(
        header.map((column, i) => ({
          column,
          missing: body.filter((r) => r[i].trim() === "").length,
          rows: body.length,
        })),
        null,
        2,
      ),
      mime: "application/json",
      filename: "missing.json",
      metrics,
    }
  if (id === "csv-cleaner" && o.trim)
    body = body.map((r) => r.map((x) => x.trim()))
  if (id === "csv-duplicates" || o.dedupe) {
    const seen = new Set<string>()
    body = body.filter((r) => {
      const key = JSON.stringify(r)
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
  }
  let columns = [...header]
  if (o.column !== undefined) {
    const col = header.indexOf(String(o.column))
    if (col < 0 || header.lastIndexOf(String(o.column)) !== col)
      throw new Error("Choose an existing, unique column name.")
    if (id === "csv-sort-filter") {
      body = body.filter((r) =>
        r[col].toLowerCase().includes(String(o.filter).toLowerCase()),
      )
      if (o.sort !== "Original")
        body.sort(
          (a, b) =>
            a[col].localeCompare(b[col], "en", { numeric: true }) *
            (o.sort === "Descending" ? -1 : 1),
        )
    }
    if (id === "csv-split-column") {
      const sep = String(o.separator)
      if (!sep) throw new Error("Enter a nonempty separator.")
      const parts = body.map((r) => r[col].split(sep))
      const count = parts.reduce((n, x) => Math.max(n, x.length), 1)
      if (count > 512)
        throw new Error("Splitting would produce more than 512 columns.")
      columns.splice(
        col,
        1,
        ...Array.from({ length: count }, (_, n) => header[col] + "_" + (n + 1)),
      )
      body = body.map((r, i) => [
        ...r.slice(0, col),
        ...Array.from({ length: count }, (_, n) => parts[i][n] ?? ""),
        ...r.slice(col + 1),
      ])
    }
    if (id === "csv-merge-columns") {
      const second = header.indexOf(String(o.second))
      if (second < 0 || second === col)
        throw new Error("Choose a different existing second column.")
      columns = header
        .filter((_, i) => i !== second)
        .map((k) => (k === header[col] ? k + "_" + header[second] : k))
      body = body.map((r) =>
        r
          .map((v, i) => (i === col ? v + String(o.separator) + r[second] : v))
          .filter((_, i) => i !== second),
      )
    }
  }
  const d = delimiters[String(o.output)],
    tsv = d === "\t"
  return {
    value: Papa.unparse([columns, ...body], {
      delimiter: d,
      newline: "\n",
      escapeFormulae: Boolean(o.safe),
    }),
    mime: tsv ? "text/tab-separated-values" : "text/csv",
    filename: tsv ? "rows.tsv" : "rows.csv",
    metrics: {
      "Input rows": metrics.Rows,
      "Output rows": body.length,
      Columns: columns.length,
    },
  }
}
