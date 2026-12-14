import { collections, tools } from "../src/catalog"
import { liveIds } from "../src/core/manifest"

export function implementationChecklist() {
  const ready = new Set(liveIds)
  const lines = [
    "# Local Toolkit implementation checklist",
    "",
    `**${ready.size} of ${tools.length} tools implemented · ${tools.length - ready.size} remaining.**`,
    "",
    "A checked tool has a registered processing engine and a workspace in the static build. An unchecked tool is in the catalog and has no released implementation. Each tool appears once under its owning category, even when several categories link to it. The checkmarks track availability. Browser tests cover the layouts and shared interactions. Manual review of individual options and assistive technology support remains separate.",
    "",
    "## Shared workspace",
    "",
    "- [x] Set up Bun installation, build, test, lint and formatting commands.",
    "- [x] Export a browser SDK that runs the same engines as the app.",
    "- [x] Add a global uploader with file-based tool suggestions.",
    "- [x] Add local recents, favorites, six light and dark palettes, settings and contact.",
    "- [x] Give sidebar categories a searchable submenu with autofocus and keyboard navigation.",
    "- [x] Remove the duplicate submenu heading and keep command-palette selection immediate.",
    "- [x] Use shadcn form controls and pair sliders with number fields in adjustable tool inspectors.",
    "- [x] Rank searches, handle typos and load directory cards and command results in batches.",
    "- [x] Support keyboard filtering in dropdowns and render long lists as users scroll.",
    "- [x] Add searchable shortcuts and related tools, with a setting to disable single-key commands.",
    "- [x] Compare input and output in the shared text workspace and undo input replacements.",
    "- [x] Split workspace code so opening one tool avoids loading every editor.",
    "- [x] Cover the reference tool catalog in the local browser research notes.",
    `- [${ready.size === tools.length ? "x" : " "}] Implement every catalog tool workspace.`,
    "",
    "## Verification",
    "",
    "- [x] Resolve the File Inspector timeout in the Open files dialog and rerun the full browser suite.",
    "- [x] Verify that exported PDF redactions remove the marked text from extraction.",
    "- [x] Check PowerPoint chart and table rendering in the exported PDF.",
    "- [x] Check every exported tool at desktop and phone widths for overflow, titles and control labels.",
    "- [x] Verify keyboard access to Related tools and focus restoration on every tool page.",
    "- [ ] Manually review each tool’s individual options, visuals and screen reader behavior.",
    "",
    "## Tool inventory",
    "",
    "Run `bun run status:update` after registering a tool to refresh this file. The checklist is versioned. Detailed planning and research stay in the ignored `plans/` directory.",
  ]
  for (const c of collections) {
    const items = tools.filter((t) => t.owner === c.id)
    const done = items.filter((t) => ready.has(t.id)).length
    lines.push(
      "",
      `### ${c.name}`,
      "",
      items.length
        ? `${done} of ${items.length} implemented.`
        : "This collection has no tools of its own.",
    )
    if (items.length) lines.push("")
    for (const t of items)
      lines.push(`- [${ready.has(t.id) ? "x" : " "}] ${t.name} (\`${t.id}\`)`)
  }
  return lines.join("\n") + "\n"
}
