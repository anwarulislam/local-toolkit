import Papa from "papaparse"
import { RE2JS } from "re2js"
import { gridDelims, type TableOp } from "./data-grid-specs"
import type { Engine } from "../types"
const str = (s: unknown) => String(s ?? ""),
  num = (s: string) => s.trim() !== "" && Number.isFinite(Number(s)),
  typed = (v: string) =>
    num(v)
      ? Number(v)
      : /^(true|false)$/i.test(v)
        ? v.toLowerCase() === "true"
        : v,
  collator = new Intl.Collator(undefined, {
    numeric: true,
    sensitivity: "base",
  })
function uniqueNames(names: string[]) {
  const seen = new Set()
  return names.map((v, i) => {
    const base = v || "Column " + (i + 1)
    let name = base,
      n = 1
    while (seen.has(name)) name = base + "_" + ++n
    seen.add(name)
    return name
  })
}
export type ColumnSummary = {
  name: string
  type: string
  missing: number
  unique: number
  min: string | number
  max: string | number
  mean?: number
  shortest: number
  longest: number
  top: [string, number][]
}
export const runGrid: Engine = async (input, o) => {
  const raw = input instanceof Blob ? await input.text() : String(input)
  if (!raw.trim()) throw new Error("Open a CSV or TSV file.")
  const parsed = Papa.parse<string[]>(
      raw.replace(/^\uFEFF/, "").replace(/\r?\n$/, ""),
      { delimiter: gridDelims[String(o.delimiter)], skipEmptyLines: false },
    ),
    error = parsed.errors.find((v) => v.code !== "UndetectableDelimiter")
  if (error) throw new Error(error.message)
  let rows = parsed.data,
    cols = uniqueNames(
      o.header
        ? rows.shift() || []
        : Array.from(
            { length: rows[0]?.length || 0 },
            (_, i) => "Column " + (i + 1),
          ),
    )
  if (!cols.length || cols.length > 4096)
    throw new Error("Provide a dataset with 1–4,096 columns.")
  if (rows.some((r) => r.length > cols.length))
    throw new Error(
      "Some records have more values than the header. Check the delimiter.",
    )
  rows = rows.map((r) => cols.map((_, i) => r[i] ?? ""))
  const ops: TableOp[] = JSON.parse(String(o.ops))
  if (!Array.isArray(ops) || ops.length > 300)
    throw new Error("Too many editing operations.")
  for (const op of ops) {
    const c = Number(op.column ?? -1),
      v = str(op.value)
    if (c >= cols.length) continue
    if (op.kind === "trim") rows = rows.map((r) => r.map((v) => v.trim()))
    else if (op.kind === "dedupe") {
      const seen = new Set()
      rows = rows.filter((r) => {
        const k = JSON.stringify(r)
        if (seen.has(k)) return false
        seen.add(k)
        return true
      })
    } else if (op.kind === "emptyRows")
      rows = rows.filter((r) => r.some((v) => v.trim()))
    else if (op.kind === "emptyCols") {
      const keep = cols
        .map((_, i) => i)
        .filter((i) => rows.some((r) => r[i].trim()))
      if (keep.length) {
        cols = keep.map((i) => cols[i])
        rows = rows.map((r) => keep.map((i) => r[i]))
      }
    } else if (op.kind === "replace") {
      if (!op.find) continue
      const expr = op.regex ? op.find : RE2JS.quote(op.find),
        re = RE2JS.compile(
          op.whole ? "^(?:" + expr + ")$" : expr,
          op.matchCase ? 0 : RE2JS.CASE_INSENSITIVE,
        )
      rows = rows.map((r) =>
        r.map((x, j) =>
          c < 0 || c === j ? re.matcher(x).replaceAll(() => v) : x,
        ),
      )
    } else if (c >= 0 && op.kind === "rename") {
      if (!v || cols.some((k, i) => k === v && i !== c))
        throw new Error("Choose a unique column name.")
      cols[c] = v
    } else if (c >= 0 && op.kind === "delete" && cols.length > 1) {
      cols.splice(c, 1)
      rows.forEach((r) => r.splice(c, 1))
    } else if (c >= 0 && op.kind === "split") {
      if (!v) throw new Error("Enter a split delimiter.")
      const chunks = rows.map((r) => r[c].split(v))
      let n = 1
      chunks.forEach((a) => {
        n = Math.max(n, a.length)
      })
      if (n > 128) throw new Error("Split produces more than 128 columns.")
      const base = cols[c]
      cols.splice(
        c,
        1,
        ...Array.from({ length: n }, (_, i) => base + "_" + (i + 1)),
      )
      cols = uniqueNames(cols)
      rows.forEach((r, i) =>
        r.splice(
          c,
          1,
          ...Array.from({ length: n }, (_, j) => chunks[i][j] || ""),
        ),
      )
    } else if (
      c >= 0 &&
      op.kind === "merge" &&
      op.other != null &&
      op.other !== c &&
      cols[op.other] != null
    ) {
      const b = op.other
      cols.push(cols[c] + "_" + cols[b])
      cols = uniqueNames(cols)
      rows.forEach((r) => r.push(r[c] + v + r[b]))
    } else if (c >= 0) {
      for (const row of rows) {
        const t = row[c]
        if (op.kind === "upper") row[c] = t.toUpperCase()
        if (op.kind === "lower") row[c] = t.toLowerCase()
        if (op.kind === "title")
          row[c] = t.toLowerCase().replace(/\b\p{L}/gu, (m) => m.toUpperCase())
        if (op.kind === "fill" && !t.trim()) row[c] = v
        if (op.kind === "convert" && t.trim()) {
          if (v === "Number" && num(t)) row[c] = String(Number(t))
          else if (v === "Integer" && num(t))
            row[c] = String(Math.trunc(Number(t)))
          else if (v === "Boolean" && /^(true|false|yes|no|0|1)$/i.test(t))
            row[c] = String(/^(true|yes|1)$/i.test(t))
          else if (v === "Date (ISO)" && Number.isFinite(Date.parse(t)))
            row[c] = new Date(t).toISOString().slice(0, 10)
        }
      }
    }
  }
  const missing = rows.reduce(
      (n, r) => n + r.filter((v) => !v.trim()).length,
      0,
    ),
    duplicates = rows.length - new Set(rows.map((r) => JSON.stringify(r))).size,
    filters: { column: number; op: string; value: string }[] = JSON.parse(
      String(o.filters),
    ),
    q = String(o.query).toLowerCase(),
    visible = rows.filter(
      (r) =>
        (!q || r.some((v) => v.toLowerCase().includes(q))) &&
        filters.every((f) => {
          const a = (r[f.column] || "").toLowerCase(),
            b = f.value.toLowerCase()
          switch (f.op) {
            case "equals":
              return a === b
            case "is not":
              return a !== b
            case "starts with":
              return a.startsWith(b)
            case ">":
              return num(a) && +a > +b
            case "≥":
              return num(a) && +a >= +b
            case "<":
              return num(a) && +a < +b
            case "≤":
              return num(a) && +a <= +b
            case "is empty":
              return !a.trim()
            case "is not empty":
              return !!a.trim()
            default:
              return a.includes(b)
          }
        }),
    )
  if (+o.sort >= 0)
    visible.sort(
      (a, b) =>
        (o.desc ? -1 : 1) *
        collator.compare(a[+o.sort] || "", b[+o.sort] || ""),
    )
  const stats: ColumnSummary[] = cols.map((name, i) => {
    const vals = visible.map((r) => r[i]).filter((v) => v.trim()),
      freq = new Map<string, number>()
    for (const v of vals) freq.set(v, (freq.get(v) || 0) + 1)
    const numbers = vals.length > 0 && vals.every(num),
      kind = numbers
        ? vals.every((v) => Number.isInteger(+v))
          ? "INTEGER"
          : "NUMBER"
        : vals.length && vals.every((v) => /^(true|false)$/i.test(v))
          ? "BOOLEAN"
          : vals.length && vals.every((v) => /^\d{4}-\d\d-\d\d/.test(v))
            ? "DATE"
            : "TEXT"
    let min = vals[0] || "",
      max = min,
      shortest = min.length,
      longest = shortest,
      sum = 0
    for (const v of vals) {
      if (numbers ? +v < +min : v < min) min = v
      if (numbers ? +v > +max : v > max) max = v
      shortest = Math.min(shortest, v.length)
      longest = Math.max(longest, v.length)
      if (numbers) sum += +v
    }
    return {
      name,
      type: kind,
      missing: visible.length - vals.length,
      unique: freq.size,
      min,
      max,
      shortest,
      longest,
      ...(numbers ? { mean: sum / vals.length } : {}),
      top: [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8),
    }
  })
  const gx = Math.min(+o.x, cols.length - 1),
    gy = Math.min(+o.y, cols.length - 1),
    groups = new Map<
      string,
      { count: number; sum: number; min: number; max: number }
    >()
  for (const r of visible) {
    const k = r[gx] || "(empty)",
      v = Number(r[gy])
    if (!num(r[gy]) && o.measure !== "Count") continue
    const g = groups.get(k) || {
      count: 0,
      sum: 0,
      min: Infinity,
      max: -Infinity,
    }
    g.count++
    g.sum += v
    g.min = Math.min(g.min, v)
    g.max = Math.max(g.max, v)
    groups.set(k, g)
  }
  const chart = [...groups]
      .slice(0, 500)
      .map(([k, g]) => [
        k,
        o.measure === "Count"
          ? g.count
          : o.measure === "Sum"
            ? g.sum
            : o.measure === "Average"
              ? g.sum / g.count
              : o.measure === "Min"
                ? g.min
                : g.max,
      ]),
    points = visible
      .filter((r) => num(r[gx]) && num(r[gy]))
      .slice(0, 5000)
      .map((r) => [+r[gx], +r[gy]]),
    hist = visible
      .map((r) => r[gx])
      .filter(num)
      .map(Number)
  let bins: [string, number][] = []
  if (hist.length) {
    const lo = hist.reduce((a, v) => Math.min(a, v), Infinity),
      hi = hist.reduce((a, v) => Math.max(a, v), -Infinity),
      count = Math.min(24, Math.ceil(Math.sqrt(hist.length))),
      w = (hi - lo || 1) / count
    bins = Array.from({ length: count }, (_, i) => [
      String(+(lo + i * w).toPrecision(5)),
      0,
    ])
    for (const v of hist)
      bins[Math.min(count - 1, Math.floor((v - lo) / w))][1]++
  }
  const exp = o.filtered ? visible : rows,
    value =
      o.format === "JSON"
        ? JSON.stringify(
            exp.map((r) =>
              Object.fromEntries(cols.map((c, i) => [c, typed(r[i])])),
            ),
            null,
            2,
          )
        : Papa.unparse([cols, ...exp], {
            delimiter: o.format === "TSV" ? "\t" : ",",
            newline: "\n",
            escapeFormulae: true,
          }),
    report = {
      cols,
      stats,
      chart,
      points,
      bins,
      rows: visible.slice(+o.page * 100, (+o.page + 1) * 100),
      total: rows.length,
      count: visible.length,
      missing,
      duplicates,
      delimiter:
        Object.keys(gridDelims).find(
          (k) => gridDelims[k] === parsed.meta.delimiter,
        ) || parsed.meta.delimiter,
    }
  return {
    value,
    mime:
      o.format === "JSON"
        ? "application/json"
        : o.format === "TSV"
          ? "text/tab-separated-values"
          : "text/csv",
    filename: "dataset." + String(o.format).toLowerCase(),
    metrics: {
      report: JSON.stringify(report),
      status: visible.length + " rows × " + cols.length + " columns",
    },
  }
}
