import type { Engine, Options } from "../types"
const tag = /(?<![\p{L}\p{N}_])#([\p{L}\p{M}\p{N}_]+)/gu
function caption(input: string, o: Options) {
  const tags = new Map<string, string>()
  let lines = input
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => {
      if (o.move)
        line = line.replace(tag, (s) => {
          tags.set(
            s.normalize().toLowerCase(),
            tags.get(s.normalize().toLowerCase()) ?? s,
          )
          return ""
        })
      if (o.collapse) line = line.replace(/[^\S\n]+/gu, " ")
      return o.trim ? line.trim() : line
    })
  if (tags.size) {
    while (lines.length && !lines.at(-1)?.trim()) lines.pop()
    if (lines.length) lines.push("")
    lines.push([...tags.values()].join(" "))
  }
  lines = o.blank
    ? lines.map((s) => (!s.trim() && o.separator === "Dots" ? "." : s))
    : lines.filter((s) => s.trim())
  return lines.join("\n")
}
function hashtags(input: string, o: Options) {
  const seen = new Map<string, string>()
  for (const phrase of input.normalize().split(/[,;\n]+|(?=#[\p{L}\p{N}_])/u)) {
    const words = phrase.match(/[\p{L}\p{N}_][\p{L}\p{M}\p{N}_]*/gu)
    if (!words) continue
    const s = words
      .map((w) =>
        o.style === "CamelCase"
          ? w.replace(/^./u, (c) => c.toUpperCase())
          : o.style === "lowercase"
            ? w.toLowerCase()
            : w,
      )
      .join("")
    if (!seen.has(s.toLowerCase())) seen.set(s.toLowerCase(), "#" + s)
  }
  let items = [...seen.values()]
  if (o.sort) items.sort((a, b) => a.localeCompare(b, "en"))
  items = items.slice(0, Number(o.max))
  return items.join(" ")
}
export function splitThread(
  input: string,
  limit: number,
  style: string,
): string[] {
  if (input.length > 200000)
    throw new Error("Threads support up to 200,000 input characters.")
  const glyphs = Array.from(
    new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(input),
    (v) => v.segment,
  )
  if (glyphs.length <= limit) return input ? [input] : []
  const suffix = (i: number, n: number) =>
    style === "None" ? "" : style === "1/5" ? ` ${i}/${n}` : ` (${i}/${n})`
  let n = 1
  for (;;) {
    const posts: string[] = []
    let start = 0
    while (start < glyphs.length) {
      const remaining = limit - suffix(posts.length + 1, n).length
      if (remaining < 1)
        throw new Error("Character limit is too small for the post numbers.")
      const last = Math.min(start + remaining, glyphs.length)
      let end = last
      if (end < glyphs.length) {
        for (let k = end; k > start; k--)
          if (/\s/u.test(glyphs[k - 1])) {
            end = k
            break
          }
      }
      posts.push(glyphs.slice(start, end).join(""))
      start = end
    }
    if (String(n).length === String(posts.length).length)
      return posts.map((v, i) => v + suffix(i + 1, posts.length))
    n = posts.length
  }
}
export const runSocial: Engine = (input, o, id) => {
  const s = String(input)
  const posts =
    id === "thread-splitter"
      ? splitThread(s, Number(o.limit), String(o.numbering))
      : null
  return {
    value: posts
      ? posts.join("\n\n")
      : id === "hashtag-formatter"
        ? hashtags(s, o)
        : caption(s, o),
    mime: "text/plain",
    filename: id + ".txt",
    ...(posts ? { metrics: { Posts: posts.length } } : {}),
  }
}
