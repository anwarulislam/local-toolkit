import type { Options, Result } from "../types"
export type MatchRow = {
  start: number
  end: number
  text: string
  groups: (string | null)[]
  names: Record<string, string> | null
}
export function matchText(id: string, s: string, o: Options): Result {
  const start = performance.now(),
    exp = new RegExp(String(o.pattern), String(o.flags)),
    rows: MatchRow[] = [],
    split = id === "regex-splitter",
    extract = id === "regex-match-extractor"
  let values: string[] = []
  if (split) {
    values = s.split(exp, 10001).map((v) => v ?? "")
    if (values.length > 10000)
      throw new Error(
        "Too many parts. Narrow the pattern or shorten the input.",
      )
    if (o.drop) values = values.filter(Boolean)
  } else {
    let m: RegExpExecArray | null
    while ((m = exp.exec(s))) {
      if (rows.length >= 10000)
        throw new Error(
          "Too many matches. Narrow the pattern or shorten the input.",
        )
      rows.push({
        start: m.index,
        end: m.index + m[0].length,
        text: m[0],
        groups: m.slice(1).map((v) => v ?? null),
        names: m.groups ?? null,
      })
      if (!exp.global) break
      if (!m[0].length) {
        const code = s.codePointAt(exp.lastIndex) ?? 0
        exp.lastIndex +=
          (exp.unicode || exp.flags.includes("v")) && code > 0xffff ? 2 : 1
      }
    }
    const ix = o.capture === "Group 1" ? 0 : o.capture === "Group 2" ? 1 : -1
    values = rows.map((r) => (ix < 0 ? r.text : (r.groups[ix] ?? "")))
    if (o.unique) values = [...new Set(values)]
  }
  const value = o.replace
      ? s.replace(new RegExp(exp), String(o.replacement))
      : values.join("\n"),
    n = split || extract ? values.length : rows.length,
    word = split ? "part" : "match"
  if (value.length > 16_000_000)
    throw new Error("The result is too large. Shorten the input.")
  return {
    value,
    filename: id + ".txt",
    mime: "text/plain",
    metrics: {
      count: n,
      rows: JSON.stringify(split || extract ? [] : rows),
      status:
        n +
        " " +
        word +
        (n === 1 ? "" : split ? "s" : "es") +
        (!split && !extract
          ? " · " + (performance.now() - start).toFixed(1) + " ms"
          : ""),
    },
  }
}
