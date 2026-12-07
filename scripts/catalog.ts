import { mkdir } from "node:fs/promises"
export const categories = [
  "images",
  "pdf",
  "data",
  "developer",
  "text",
  "design",
  "career",
  "files",
  "utilities",
  "business",
  "social",
  "security",
  "media",
]
const clean = (s: string) =>
  s
    .replace(/\\([|*[\]`~])/g, "$1")
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
export async function readPlans() {
  const tools: { id: string; name: string; summary: string; owner: string }[] =
    []
  const collections: { id: string; name: string; ids: string[] }[] = []
  for (const owner of categories) {
    const md = await Bun.file(`plans/categories/${owner}.md`).text()
    const ids = Array.from(
      (md.split("## Catalog order")[1] ?? "")
        .split("## Tool specifications")[0]
        .matchAll(/#tool-([a-z0-9-]+)\)/g),
      (m) => m[1],
    )
    collections.push({
      id: owner,
      name: owner === "pdf" ? "PDF" : owner[0].toUpperCase() + owner.slice(1),
      ids,
    })
    for (const m of md.matchAll(
      /<a id="tool-([^"]+)"><\/a>\s*### \[(.*?)\]\(https:\/\/jellykit\.site\/tools\/[^)]+\)\s*\*\*Scope\.\*\* (.+)/g,
    ))
      tools.push({ id: m[1], name: clean(m[2]), summary: clean(m[3]), owner })
  }
  const unique = new Set(tools.map((x) => x.id))
  if (
    unique.size !== tools.length ||
    collections.some((c) => c.ids.some((id) => !unique.has(id)))
  )
    throw new Error("Invalid category membership or duplicate tool")
  return { tools, collections }
}
if (import.meta.main) {
  await mkdir("src/catalog", { recursive: true })
  await Bun.write(
    "src/catalog/generated.json",
    JSON.stringify(await readPlans()) + "\n",
  )
}
