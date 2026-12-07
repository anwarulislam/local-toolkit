import { LoremIpsum } from "lorem-ipsum"
import { parseDocument, DomUtils } from "htmlparser2"
import type { Options, Engine, Result } from "../types"
const ranges = [
  /https?:\/\/[^\s<>"']+/giu,
  /[\p{L}\d.!#$%&'*+/=?^_`{|}~-]+@[\p{L}\d-]+(?:\.[\p{L}\d-]+)+/gu,
  /(?<![\p{L}\p{N}])#[\p{L}\p{M}\p{N}_]+/gu,
  /(?<![\p{L}\p{N}._%+-])@[\p{L}\p{M}\p{N}_]+/gu,
  /[+-]?(?:\d+(?:\.\d+)?|\.\d+)/g,
  /(?:\+?\d{1,3}[ .-]?)?(?:\(\d{2,4}\)|\d{2,4})[ .-]?\d{3,4}[ .-]?\d{3,4}\b/g,
]
import { extractNames } from "./clean-specs"
function rng(seed: number) {
  let x = seed || crypto.getRandomValues(new Uint32Array(1))[0]
  return () => (x = (Math.imul(1664525, x) + 1013904223) >>> 0) / 4294967296
}
const lines = (s: string) => (s ? s.split(/\r\n|\n|\r/) : [])
export function cleanText(s: string, o: Options) {
  const before = lines(s).length,
    eol = s.match(/\r\n|\n|\r/)?.[0] || "\n"
  let a = lines(s)
  if (o.mode === "Extract") {
    const ix = extractNames.indexOf(String(o.extract)),
      found = s.match(ranges[ix]) || [],
      list = o.unique ? [...new Set(found)] : found
    return {
      value: list.join("\n"),
      status: list.length + " " + String(o.extract).toLowerCase() + " found",
    }
  }
  if (o.tags)
    s = DomUtils.textContent(parseDocument(s, { decodeEntities: true }))
  if (o.quotes) s = s.replace(/[“”„‟]/g, '"').replace(/[‘’‚‛]/g, "'")
  if (o.urls) s = s.replace(ranges[0], "")
  if (o.emails) s = s.replace(ranges[1], "")
  a = lines(s).map((line) => {
    let v = line
    if (o.numbers) v = v.replace(/^\s*\d+[.)\]:-]?\s+/, "")
    if (o.spaces) v = v.replace(/[^\S\r\n]+/g, " ")
    return o.trim ? v.trim() : v
  })
  if (o.empty) a = a.filter((v) => v.trim())
  if (o.fold || o.dedup) {
    const seen = new Set<string>()
    a = a.filter((v) => {
      const k = o.fold ? v.toLowerCase() : v
      if (seen.has(k)) return false
      seen.add(k)
      return true
    })
  }
  if (o.asc || o.desc || o.natural || o.length) {
    const col = new Intl.Collator("en", { numeric: !!o.natural })
    a.sort(
      (l, r) =>
        (o.length ? l.length - r.length : col.compare(l, r)) *
        (o.desc ? -1 : 1),
    )
  }
  if (o.reverse) a.reverse()
  if (o.shuffle) {
    const rand = rng(Number(o.seed))
    for (let i = a.length - 1; i > 0; i--) {
      const k = Math.floor(rand() * (i + 1))
      ;[a[i], a[k]] = [a[k], a[i]]
    }
  }
  return { value: a.join(eol), status: before + " → " + a.length + " lines" }
}
const common = new Set(
  "a an the i we our is are it its and or of by in on to for from that this with as be at he she they them their you your but was were has have had not so do does".split(
    " ",
  ),
)
export function repeats(s: string, o: Options) {
  const words =
      s.toLowerCase().match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) || [],
    freq = new Map<string, number>(),
    doubled = new Set<string>(),
    phrase = o.mode === "Phrases"
  if (words.length > 75000) throw new Error("Use up to 75,000 words at a time.")
  for (let i = 0; i < words.length; i++) {
    const w = words[i]
    if (w === words[i - 1]) doubled.add(w + " " + w)
    if (!phrase) {
      if (w.length >= Number(o.length) && !(o.common && common.has(w)))
        freq.set(w, (freq.get(w) || 0) + 1)
      continue
    }
    let p = w
    for (let j = 1; j < 8 && i + j < words.length; j++) {
      p += " " + words[i + j]
      if (j + 1 >= Number(o.words)) freq.set(p, (freq.get(p) || 0) + 1)
    }
  }
  const all = [...freq].filter(([, n]) => n > 1),
    hidden = new Set<string>()
  if (phrase)
    for (const [p, n] of all) {
      const parts = p.split(" ")
      if (parts.length > Number(o.words))
        for (const sub of [
          parts.slice(1).join(" "),
          parts.slice(0, -1).join(" "),
        ])
          if (freq.get(sub) === n) hidden.add(sub)
    }
  return {
    rows: all
      .filter(([p]) => !hidden.has(p))
      .sort(
        ([a, n], [b, m]) =>
          m - n ||
          (phrase ? b.split(" ").length - a.split(" ").length : 0) ||
          a.localeCompare(b),
      )
      .slice(0, 2500),
    doubled: [...doubled],
  }
}
export const runClean: Engine = (input, o, id): Result => {
  const s = String(input)
  let value = "",
    metrics: Record<string, string | number> = {}
  if (id === "lorem-ipsum") {
    const rand = rng(Number(o.seed)),
      gen = new LoremIpsum({ random: rand }),
      count = Number(o.count),
      first = "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
      para = o.mode === "Paragraphs",
      word = o.mode === "Words"
    if ((para && count > 50) || (!para && !word && count > 200))
      throw new Error(
        "Choose up to 50 paragraphs, 200 sentences or 1,000 words.",
      )
    if (word) {
      const v = gen.generateWords(count).split(" ")
      if (o.start)
        v.splice(
          0,
          Math.min(count, 8),
          ...first.replace(/[.,]/g, "").split(" ").slice(0, count),
        )
      value = v.join(" ")
    } else {
      const blocks = Array.from({ length: para ? count : 1 }, (_, i) => {
        const v = gen.generateSentences(
          para ? 3 + Math.floor(rand() * 4) : count,
        )
        return !i && o.start ? v.replace(/^[^.]+\./, first) : v
      })
      value = blocks.join("\n\n")
    }
    if (o.html)
      value = value
        .split(/\n\n/)
        .map((p) => "<p>" + p + "</p>")
        .join("\n")
    metrics.status =
      value.trim().split(/\s+/).length +
      " words · " +
      value.length +
      " characters"
  } else if (id === "repeated-phrase-finder") {
    const r = repeats(s, o)
    value = r.rows.map(([p, n]) => n + "\t" + p).join("\n")
    metrics = {
      Rows: JSON.stringify(r.rows),
      Doubled: JSON.stringify(r.doubled),
      status:
        r.rows.length +
        " repeated " +
        String(o.mode).toLowerCase() +
        " · " +
        r.doubled.length +
        " doubled words",
    }
  } else {
    const r = cleanText(s, o)
    value = r.value
    metrics.status = r.status
  }
  return { value, mime: "text/plain", filename: "result.txt", metrics }
}
