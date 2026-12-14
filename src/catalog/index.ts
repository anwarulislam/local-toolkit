import catalog from "./generated.json"
export const { tools, collections } = catalog
export type Entry = (typeof tools)[number]
export const byId = new Map(tools.map((x) => [x.id, x]))

const membership = new Map(collections.map((c) => [c.id, new Set(c.ids)]))
const normalize = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/\p{Mark}/gu, "")
    .toLowerCase()
    .replace(/[-_\s/]+/g, " ")
    .trim()
const index = tools.map((tool) => {
  const name = normalize(tool.name),
    id = normalize(tool.id)
  return {
    tool,
    name,
    id,
    words: (name + " " + id).split(" "),
    all: name + " " + id + " " + normalize(tool.summary) + " " + tool.owner,
  }
})

// A single insertion, deletion, substitution or adjacent transposition.
function near(word: string, term: string) {
  if (term.length < 4 || Math.abs(word.length - term.length) > 1) return false
  let i = 0
  while (i < term.length && word[i] === term[i]) i++
  if (word.length !== term.length) {
    const [long, short] =
      word.length > term.length ? [word, term] : [term, word]
    return long.slice(i + 1) === short.slice(i)
  }
  return (
    word.slice(i + 1) === term.slice(i + 1) ||
    (word[i] === term[i + 1] &&
      word[i + 1] === term[i] &&
      word.slice(i + 2) === term.slice(i + 2))
  )
}

export function searchCatalog(query: string, category?: string) {
  const members = category ? membership.get(category) : null
  const q = normalize(query)
  const entries = category
    ? index.filter(({ tool }) => members?.has(tool.id))
    : index
  if (!q) return entries.map((e) => e.tool)
  const tokens = q.split(" ")
  const results: { tool: Entry; score: number }[] = []
  for (const { tool, name, id, words, all } of entries) {
    if (!tokens.every((t) => all.includes(t))) continue
    const score =
      name === q || id === q
        ? 0
        : name.startsWith(q) || id.startsWith(q)
          ? 1
          : tokens.every((t) => words.some((w) => w.startsWith(t)))
            ? 2
            : tokens.every((t) => name.includes(t) || id.includes(t))
              ? 3
              : 4
    results.push({ tool, score })
  }
  if (results.length)
    return results
      .sort(
        (a, b) => a.score - b.score || a.tool.name.length - b.tool.name.length,
      )
      .map((r) => r.tool)
  return entries
    .filter(({ words }) =>
      tokens.every((t) => words.some((w) => w.startsWith(t) || near(w, t))),
    )
    .map((e) => e.tool)
}
