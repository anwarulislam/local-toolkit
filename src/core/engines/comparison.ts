import { createTwoFilesPatch, diffArrays } from "diff"
import type { Engine, Options } from "../types"
import { runJson } from "./json"
export type Pair = {
  left: number | null
  right: number | null
  oldText: string
  newText: string
  kind: "same" | "change"
}
export type Comparison = {
  rows: Pair[]
  added: number
  removed: number
  patch: string
}
export async function compareSources(
  original: string,
  modified: string,
  o: Options,
): Promise<Comparison> {
  if (original.length + modified.length > 8_000_000)
    throw new Error("Choose two texts under 8 MB combined.")
  if (o.mode === "JSON (semantic)") {
    const fmt = async (s: string, side: string) => {
      try {
        return String(
          (
            await runJson(
              s,
              { sort: true, indent: "2 spaces" },
              "json-formatter",
            )
          ).value,
        )
      } catch (e) {
        throw new Error(
          side + " JSON: " + (e instanceof Error ? e.message : "Invalid JSON"),
        )
      }
    }
    original = await fmt(original, "Original")
    modified = await fmt(modified, "Modified")
  }
  const lines = (s: string) => {
      const a = s.replace(/\r\n?/g, "\n").split("\n")
      if (a.at(-1) === "") a.pop()
      return a
    },
    a = lines(original),
    b = lines(modified)
  if (a.length + b.length > 100000)
    throw new Error("Compare up to 100,000 lines at a time.")
  const normalize = (line: string) => {
    const s = o.ignoreWhitespace ? line.trim().replace(/\s+/g, " ") : line
    return o.ignoreCase ? s.toLowerCase() : s
  }
  const chunks = diffArrays(a.map(normalize), b.map(normalize), {
    timeout: 1800,
    maxEditLength: 10000,
  })
  if (!chunks)
    throw new Error("The differences are too large. Compare smaller sections.")
  let ai = 0,
    bi = 0,
    added = 0,
    removed = 0
  const rows: Pair[] = []
  for (let i = 0; i < chunks.length; i++) {
    const c = chunks[i]
    if (!c.added && !c.removed) {
      for (let k = 0; k < c.count; k++)
        rows.push({
          left: ai + 1,
          right: bi + 1,
          oldText: a[ai++],
          newText: b[bi++],
          kind: "same",
        })
      continue
    }
    let na = 0,
      nb = 0
    while (i < chunks.length && (chunks[i].added || chunks[i].removed)) {
      if (chunks[i].added) nb += chunks[i].count
      else na += chunks[i].count
      i++
    }
    i--
    added += nb
    removed += na
    for (let k = 0; k < Math.max(na, nb); k++)
      rows.push({
        left: k < na ? ai + k + 1 : null,
        right: k < nb ? bi + k + 1 : null,
        oldText: k < na ? a[ai + k] : "",
        newText: k < nb ? b[bi + k] : "",
        kind: "change",
      })
    ai += na
    bi += nb
  }
  const target =
    o.ignoreWhitespace || o.ignoreCase
      ? rows
          .filter((r) => r.right !== null)
          .map((r) => (r.kind === "same" ? r.oldText : r.newText))
          .join("\n") + (modified.endsWith("\n") ? "\n" : "")
      : modified
  const patch = createTwoFilesPatch(
    "original",
    "modified",
    original,
    target,
    undefined,
    undefined,
    {
      context: 3,
      maxEditLength: 10000,
      timeout: 1800,
    },
  )
  if (patch == null)
    throw new Error("The patch is too large. Compare smaller sections.")
  return { rows, added, removed, patch }
}
export const runComparison: Engine = async (input, o) => {
  const r = await compareSources(String(input), String(o.modified), o),
    report = o.format === "Report"
  return {
    value: report ? JSON.stringify(r) : r.patch,
    filename: report ? "comparison.json" : "changes.diff",
    mime: report ? "application/json" : "text/x-diff",
    metrics: { additions: r.added, deletions: r.removed },
  }
}
