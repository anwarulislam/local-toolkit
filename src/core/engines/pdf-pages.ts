export function pageList(source: string, count: number) {
  const ids = Array.from({ length: count }, (_, i) => i),
    s = source.trim().toLowerCase()
  if (s === "all") return ids
  if (s === "odd" || s === "even")
    return ids.filter((i) => i % 2 === (s === "odd" ? 0 : 1))
  const result: number[] = []
  for (const part of s.split(",")) {
    const m = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(part.trim())
    if (!m) throw new Error("Enter page numbers or ranges such as 1, 3-5.")
    const a = Number(m[1]),
      b = Number(m[2] ?? m[1])
    if (a < 1 || a > count || b < 1 || b > count)
      throw new Error("Page selection is outside the document.")
    if (result.length + Math.abs(a - b) + 1 > 10000)
      throw new Error("Selection exceeds 10,000 pages.")
    for (let i = a; ; i += a <= b ? 1 : -1) {
      result.push(i - 1)
      if (i === b) break
    }
  }
  return result
}
