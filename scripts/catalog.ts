import { audioPairs } from "../src/core/engines/audio-fx-specs"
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
  // Format presets share the converter's implementation and supported codecs.
  const position = tools.findIndex((t) => t.id === "audio-converter")
  const media = collections.find((c) => c.id === "media")!
  Object.assign(tools[position], {
    name: "Audio Converter",
    summary:
      "Convert audio to WAV, MP3, FLAC, M4A or OGG. Change sample rate, channels and quality in batches.",
  })
  tools.splice(
    position + 1,
    0,
    ...audioPairs.map(({ id, from, to }) => ({
      id,
      name: from + " to " + to,
      owner: "media",
      summary: `Convert ${from} files to ${to} in your browser. Preview the result and download individual files or a ZIP.`,
    })),
  )
  media.ids.splice(
    media.ids.indexOf("audio-converter") + 1,
    0,
    ...audioPairs.map((pair) => pair.id),
  )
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
