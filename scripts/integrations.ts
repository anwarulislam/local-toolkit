import { implementationChecklist } from "./implementation-checklist"
import { tools, collections } from "../src/catalog"
import { liveIds, lookupTool } from "../src/core/manifest"
export function integrationReport() {
  const available = new Set(liveIds)
  const names = new Set(tools.map((t) => t.id))
  if (liveIds.some((id) => !names.has(id)))
    throw new Error("Available tool is missing from catalog.")
  const lines = [
    "# Integration status",
    "",
    `**${available.size} of ${tools.length} tools** have an English workspace and a programmatic engine. The remaining ${tools.length - available.size} have specifications. Full reference UI and accessibility acceptance is tracked separately in the [master checklist](README.md#per-tool-implementation-checklist).`,
    "",
    "Run `bun run status:update` after registering a tool. The test suite checks this inventory against the manifest.",
    "",
    "| Category | Available in category | Available tools owned here |",
    "|---|---:|---:|",
  ]
  for (const c of collections) {
    const own = tools.filter((t) => t.owner === c.id)
    lines.push(
      `| [${c.name}](categories/${c.id}.md) | ${c.ids.filter((id) => available.has(id)).length} / ${c.ids.length} | ${own.filter((t) => available.has(t.id)).length} / ${own.length} |`,
    )
  }
  lines.push(
    "",
    "Career has one editorial placement and no processing tool. Shared tools appear in each applicable category. Each engine is listed only once below.",
  )
  for (const c of collections) {
    const items = tools.filter((t) => t.owner === c.id && available.has(t.id))
    if (!items.length) continue
    lines.push(
      "",
      "## " + c.name,
      "",
      "| Tool specification | Engine | Test suite |",
      "|---|---|---|",
    )
    for (const t of items) {
      const group = lookupTool(t.id).group
      lines.push(
        `| [${t.name}](categories/${c.id}.md#tool-${t.id}) | [${t.id}](../src/core/engines/${group}.ts) | [${group}](../tests/${group}.test.ts) |`,
      )
    }
  }
  return lines.join("\n") + "\n"
}
if (import.meta.main) {
  await Bun.write("docs/implementation-checklist.md", implementationChecklist())
  if (await Bun.file("plans/categories/images.md").exists())
    await Bun.write("plans/integrations.md", integrationReport())
}
