import * as change from "change-case"
import { caseIds, metricIds } from "./text-specs"
import type { Engine, Result } from "../types"
const cases: Record<string, (s: string) => string> = {
  "camel-case": change.camelCase,
  "pascal-case": change.pascalCase,
  "snake-case": change.snakeCase,
  "kebab-case": change.kebabCase,
  "constant-case": change.constantCase,
  "dot-case": change.dotCase,
  "path-case": change.pathCase,
  lowercase: (s) => s.toLowerCase(),
  uppercase: (s) => s.toUpperCase(),
  "title-case": change.capitalCase,
  "sentence-case": change.sentenceCase,
}
const extract: Record<string, RegExp> = {
  "extract-emails":
    /[\p{L}\d.!#$%&'*+/=?^_`{|}~-]+@[\p{L}\d-]+(?:\.[\p{L}\d-]+)+/gu,
  "extract-urls": /https?:\/\/[^\s<>"']+/giu,
  "extract-mentions": /(?<![\p{L}\p{N}._%+-])@[\p{L}\p{M}\p{N}_]+/gu,
  "extract-hashtags": /(?<![\p{L}\p{N}])#[\p{L}\p{M}\p{N}_]+/gu,
  "extract-numbers": /[+-]?(?:\d+(?:\.\d+)?|\.\d+)/g,
}
const result = (value: string, metrics?: Result["metrics"]): Result => ({
  value,
  mime: "text/plain",
  filename: "result.txt",
  metrics,
})
export const runText: Engine = (input, o, id) => {
  const s = String(input),
    eol = s.match(/\r\n|\n|\r/)?.[0] ?? "\n",
    lines = s.split(/\r\n|\n|\r/)
  if (caseIds.includes(id) || id === "case-converter")
    return result(cases[String(id === "case-converter" ? o.style : id)](s))
  if (id === "slug-generator")
    return result(change.kebabCase(s.normalize("NFKD").replace(/\p{M}+/gu, "")))
  if (metricIds.includes(id) || id === "duplicate-word-finder") {
    const freq = new Map<string, number>()
    let words = 0
    for (const seg of new Intl.Segmenter("en", { granularity: "word" }).segment(
      s,
    ))
      if (seg.isWordLike) {
        words++
        const key = seg.segment.toLowerCase()
        freq.set(key, (freq.get(key) ?? 0) + 1)
      }
    if (id === "duplicate-word-finder")
      return result(
        [...freq]
          .filter(([, n]) => n > 1)
          .sort((a, b) => b[1] - a[1])
          .map(([w, n]) => w + "\t" + n)
          .join("\n"),
      )
    let characters = 0,
      sentences = 0
    for (const _ of new Intl.Segmenter("en", {
      granularity: "grapheme",
    }).segment(s))
      characters++
    for (const item of new Intl.Segmenter("en", {
      granularity: "sentence",
    }).segment(s))
      if (item.segment.trim()) sentences++
    const metrics = {
      Words: words,
      Characters: characters,
      "UTF-8 bytes": new TextEncoder().encode(s).length,
      Sentences: sentences,
      Paragraphs: s.trim() ? s.trim().split(/(?:\r?\n[ \t]*){2,}/).length : 0,
      Lines: s ? lines.length : 0,
      "Unique words": freq.size,
      "Reading seconds": Math.ceil((words / (Number(o.wpm) || 200)) * 60),
    }
    const keys: Record<string, keyof typeof metrics> = {
      "word-counter": "Words",
      "character-counter": "Characters",
      "line-counter": "Lines",
      "paragraph-counter": "Paragraphs",
      "sentence-counter": "Sentences",
      "reading-time": "Reading seconds",
    }
    return result(
      id === "text-analyzer"
        ? Object.entries(metrics)
            .map(([k, v]) => k + ": " + v)
            .join("\n")
        : String(metrics[keys[id]]),
      metrics,
    )
  }
  if (Object.hasOwn(extract, id)) {
    let matches: string[] = s.match(extract[id]) ?? []
    if (id === "extract-urls")
      matches = matches.map((x) => x.replace(/[.,;!?]+$/, ""))
    return result(matches.join("\n"), { Matches: matches.length })
  }
  switch (id) {
    case "remove-duplicate-lines":
      return result([...new Set(lines)].join(eol))
    case "sort-lines": {
      const collator = new Intl.Collator("en", {
        numeric: o.order === "Natural",
      })
      return result(
        lines
          .sort(
            (a, b) =>
              (o.order === "Length"
                ? a.length - b.length
                : collator.compare(a, b)) * (o.descending ? -1 : 1),
          )
          .join(eol),
      )
    }
    case "reverse-lines":
      return result(lines.reverse().join(eol))
    case "remove-empty-lines":
      return result(lines.filter((x) => x.trim()).join(eol))
    case "trim-whitespace":
      return result(lines.map((x) => x.trim()).join(eol))
    case "remove-extra-spaces":
      return result(s.replace(/[^\S\r\n]+/g, " "))
    case "line-numbers":
      return result(lines.map((v, i) => `${i + 1}\t${v}`).join(eol))
    case "whitespace-visualizer":
      return result(
        s
          .replaceAll(" ", "·")
          .replaceAll("\t", "→")
          .replace(/\r\n|\n|\r/g, (x) => "↵" + x),
      )
    case "find-replace": {
      if (!o.find) throw new Error("Enter text to find.")
      return result(s.split(String(o.find)).join(String(o.replacement)))
    }
    default:
      throw new Error("Unsupported text operation")
  }
}
