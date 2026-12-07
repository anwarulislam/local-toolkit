import catalog from "./generated.json"
export const { tools, collections } = catalog
export type Entry = (typeof tools)[number]
export const byId = new Map(tools.map((x) => [x.id, x]))
export function searchCatalog(query: string, category?: string) {
  const membership = category
    ? new Set(collections.find((c) => c.id === category)?.ids ?? [])
    : null
  const tokens = query
    .trim()
    .toLocaleLowerCase("en")
    .split(/\s+/)
    .filter(Boolean)
  return tools.filter(
    (t) =>
      (!membership || membership.has(t.id)) &&
      tokens.every((s) =>
        (t.name + " " + t.summary + " " + t.id + " " + t.owner)
          .toLocaleLowerCase("en")
          .includes(s),
      ),
  )
}
