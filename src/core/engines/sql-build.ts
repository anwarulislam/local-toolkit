import Papa from "papaparse"
import { sqlDialects } from "./sql-build-specs"
import type { Engine } from "../types"
const numeric = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:e[+-]?\d+)?$/i
function kind(s: string) {
  return /^-?(?:0|[1-9]\d*)$/.test(s)
    ? "int"
    : numeric.test(s)
      ? "real"
      : /^(true|false)$/i.test(s)
        ? "bool"
        : /^\d{4}-\d{2}-\d{2}$/.test(s)
          ? "date"
          : "str"
}
const types = {
  int: ["BIGINT", "BIGINT", "INTEGER", "BIGINT"],
  real: ["NUMERIC", "DECIMAL(18,6)", "REAL", "DECIMAL(18,6)"],
  bool: ["BOOLEAN", "TINYINT(1)", "INTEGER", "BIT"],
  date: ["DATE", "DATE", "TEXT", "DATE"],
  str: ["TEXT", "TEXT", "TEXT", "NVARCHAR(MAX)"],
}
export const runSqlBuild: Engine = (input, o, id) => {
  const s = String(input).trim(),
    d = sqlDialects.indexOf(String(o.dialect)),
    open = ['"', "`", '"', "["][d],
    close = d === 3 ? "]" : open,
    identifier = (v: string) => {
      if (!v.trim() || Array.from(v).some((c) => c.charCodeAt(0) < 32))
        throw new Error("Provide a valid identifier.")
      return open + v.replaceAll(close, close + close) + close
    },
    quote = (v: string) =>
      "'" +
      (d === 1 ? v.replaceAll("\\", "\\\\") : v).replaceAll("'", "''") +
      "'"
  let value = "",
    n = 0
  const clause = id === "sql-in-clause"
  if (!s)
    return {
      value,
      filename: id + ".sql",
      mime: "text/plain",
      metrics: { status: "Ready" },
    }
  if (clause) {
    let parts = s
      .split(/\r?\n/)
      .map((t) => t.trim())
      .filter(Boolean)
    n = parts.length
    if (o.unique) parts = [...new Set(parts)]
    const raw =
      o.quote === "Never" ||
      (o.quote === "Auto" && parts.every((v) => numeric.test(v)))
    value =
      identifier(String(o.column)) +
      " IN (\n  " +
      parts.map((v) => (raw ? v : quote(v))).join(", ") +
      "\n)"
  } else {
    let keys: string[], rows: (string | null)[][]
    if (o.mode === "CSV") {
      const res = Papa.parse<string[]>(s.replace(/^\uFEFF/, ""), {
        skipEmptyLines: "greedy",
      })
      const err = res.errors.find((e) => e.code !== "UndetectableDelimiter")
      if (err) throw new Error(err.message)
      ;[keys, ...rows] = res.data
      if (new Set(keys).size !== keys.length)
        throw new Error("Column names must be unique.")
      if (rows.some((r) => r.length !== keys.length))
        throw new Error("Every row must have the same number of columns.")
    } else {
      const arr: unknown = JSON.parse(s)
      if (
        !Array.isArray(arr) ||
        !arr.length ||
        !arr.every((v) => v && typeof v === "object" && !Array.isArray(v))
      )
        throw new Error("Enter an array of records.")
      keys = [...new Set(arr.flatMap((v) => Object.keys(v)))]
      rows = arr.map((v) =>
        keys.map((k) => {
          const a = Object.hasOwn(v, k) ? v[k] : null
          return a == null
            ? null
            : typeof a === "object"
              ? JSON.stringify(a)
              : String(a)
        }),
      )
    }
    if (!keys.length) throw new Error("Provide at least one column.")
    const names = keys.map(identifier),
      table = identifier(String(o.table)),
      kinds = keys.map((_, i) => {
        const found = new Set(
          rows
            .map((r) => r[i])
            .filter((v): v is string => v != null && v !== "")
            .map(kind),
        )
        return found.size === 1
          ? [...found][0]
          : found.size && [...found].every((x) => x === "int" || x === "real")
            ? "real"
            : "str"
      }),
      statements: string[] = []
    if (o.ddl)
      statements.push(
        "CREATE TABLE " +
          table +
          " (\n" +
          names.map((v, i) => "  " + v + " " + types[kinds[i]][d]).join(",\n") +
          "\n);",
      )
    const lit = (v: string | null, i: number) =>
      v == null || (v === "" && o.empty)
        ? "NULL"
        : v === ""
          ? quote("")
          : kinds[i] === "int" || kinds[i] === "real"
            ? v
            : kinds[i] === "bool"
              ? d === 0
                ? v.toUpperCase()
                : v.toLowerCase() === "true"
                  ? "1"
                  : "0"
              : quote(v)
    n = rows.length
    for (let i = 0; i < n; i += Number(o.batch))
      statements.push(
        "INSERT INTO " +
          table +
          " (" +
          names.join(", ") +
          ") VALUES\n" +
          rows
            .slice(i, i + Number(o.batch))
            .map((row) => "  (" + row.map(lit).join(", ") + ")")
            .join(",\n") +
          ";",
      )
    value = statements.join("\n\n")
  }
  return {
    value,
    filename: id + ".sql",
    mime: "text/plain",
    metrics: { status: n + (clause ? " values" : " rows") + " → SQL" },
  }
}
