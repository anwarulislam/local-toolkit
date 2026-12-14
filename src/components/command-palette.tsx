"use client"
import { useLayoutEffect, useState } from "react"
import { useCommandState } from "cmdk"
import { availableActions, openPanel, perform, type Panel } from "./shortcuts"
import { usePathname, useRouter } from "next/navigation"
import { CornerDownLeft, Navigation, Star, Keyboard } from "lucide-react"
import { byId, collections, searchCatalog } from "@/catalog"
import { liveIds } from "@/core/manifest"
import { recentAge, type Library } from "@/core/library"
import { reopenFile } from "@/core/reopen"
import { CategoryIcon, ToolIcon } from "./tool-icon"
import { FileBadge, fileSize } from "./library-views"
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandEmpty,
} from "./ui/command"
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "./ui/dialog"
import { Kbd } from "./ui/kbd"
import { Button } from "./ui/button"
const descriptions: Record<string, string> = {
  images: "Edit, compress and resize images.",
  pdf: "Merge, split and organize documents.",
  data: "Explore CSV, JSON and tabular data.",
  developer: "Format code, encode data and generate IDs.",
  text: "Count, clean up and transform text.",
  design: "Work with color, contrast and typography.",
  files: "Inspect file types, metadata and archives.",
  utilities: "Convert units and run everyday calculations.",
  business: "Work out prices, margins and returns.",
  social: "Prepare content for social platforms.",
  security: "Generate passwords, keys and checksums.",
  media: "Generate and inspect audio and video.",
}
const available = new Set(liveIds)
const pages = [
  "Recent",
  "Favorites",
  "Settings",
  "Privacy",
  "Contact",
  "Career",
]
const batchSize = 24

// Keyboard navigation can advance several rows before the next scroll event.
// Subscribe just to the edge of the list, so arrows don't re-render the dialog.
function LoadNextBatch({ edge, load }: { edge: string[]; load: () => void }) {
  const nearEnd = useCommandState((state) => edge.includes(state.value))
  useLayoutEffect(() => {
    if (nearEnd) load()
  }, [nearEnd, load])
  return null
}

export function SearchPalette({
  library: l,
  mode,
  close,
}: {
  mode: Panel
  library: Library
  close: () => void
}) {
  const router = useRouter(),
    [q, setQ] = useState(""),
    query = q.toLowerCase().trim()
  const [limit, setLimit] = useState(batchSize)
  const [actions] = useState(availableActions)
  const id = usePathname().split("/")[2]
  const category = mode === "related" ? byId.get(id)?.owner : undefined
  const related = collections.find((c) => c.id === category)
  const help = mode === "shortcuts",
    global = mode === "search"
  const title = help
    ? "Keyboard shortcuts"
    : related
      ? "Related tools"
      : "Search Local Toolkit"
  const favorites =
    global && !query
      ? l.favorites.filter((v) => available.has(v)).slice(0, 6)
      : []
  const recent =
    global && !query
      ? l.recent
          .filter((v) => available.has(v) && !favorites.includes(v) && v !== id)
          .slice(0, 5)
      : []
  const recentFiles = global
    ? l.files
        .filter(
          (f) =>
            available.has(f.tool) &&
            (f.name + " " + (byId.get(f.tool)?.name ?? ""))
              .toLowerCase()
              .includes(query),
        )
        .slice(0, query ? 30 : 4)
    : []
  const cats = global
    ? collections.filter(
        (c) =>
          c.ids.length && (c.name + " tools").toLowerCase().includes(query),
      )
    : []
  const regular =
    help || (global && !query)
      ? []
      : searchCatalog(q, category).filter(
          (t) => available.has(t.id) && (!related || id !== t.id),
        )
  const commands =
    related || (global && !query)
      ? []
      : actions.filter(
          (a) =>
            !("panel" in a && a.panel === mode) &&
            a.name.toLowerCase().includes(query),
        )
  const go = (path: string) => {
    close()
    router.push(path)
  }
  function row(
    key: string,
    name: string,
    summary: string,
    icon: React.ReactNode,
    act: () => void,
    keys?: readonly string[],
  ) {
    return (
      <CommandItem key={key} value={key} onSelect={act}>
        {icon}
        <span className="result-copy">
          <strong>{name}</strong>
          <small>{summary}</small>
        </span>
        {keys ? (
          <span className="ml-auto flex gap-1">
            {keys.map((key) => (
              <Kbd key={key}>
                {key === "Mod"
                  ? /Mac|iPhone|iPad/i.test(navigator.platform)
                    ? "⌘"
                    : "Ctrl"
                  : key}
              </Kbd>
            ))}
          </span>
        ) : (
          <CornerDownLeft aria-hidden className="selected-return" />
        )}
      </CommandItem>
    )
  }
  function tool(id: string) {
    const t = byId.get(id)!
    return row(
      "tool-" + id,
      t.name,
      t.summary,
      <>
        <ToolIcon id={id} />
        {query && l.favorites.includes(id) && <Star aria-label="Favorite" />}
      </>,
      () => go("/tools/" + id + "/"),
    )
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="search-panel"
        initialFocus={() =>
          document.querySelector<HTMLInputElement>(".search-entry input")
        }
      >
        <DialogTitle className="sr-only">{title}</DialogTitle>
        <DialogDescription className="sr-only">
          {help
            ? "Choose a command or use its keyboard shortcut."
            : related
              ? "Search more tools in " + related.name
              : "Search tools, categories, recent files and workspace pages."}
        </DialogDescription>
        <Command label={title} shouldFilter={false} loop>
          {regular.length > limit && (
            <LoadNextBatch
              edge={regular
                .slice(limit - 6, limit)
                .map((tool) => "tool-" + tool.id)}
              load={() => setLimit(limit + batchSize)}
            />
          )}
          <div className="search-entry">
            <CommandInput
              value={q}
              onValueChange={(v) => {
                setQ(v)
                setLimit(batchSize)
              }}
              placeholder={
                help
                  ? "Find an action…"
                  : related
                    ? "Search " + related.name + " tools…"
                    : "Search tools, categories, recent files…"
              }
            />
            <Button
              variant="ghost"
              size="sm"
              aria-label="Close search"
              onClick={close}
            >
              <Kbd>Esc</Kbd>
            </Button>
          </div>
          <CommandList
            onScroll={(event) => {
              const list = event.currentTarget
              if (regular.length <= limit) return
              const group = list.querySelector("[data-tool-results]")
              if (
                group &&
                group.getBoundingClientRect().bottom <
                  list.getBoundingClientRect().bottom + 160
              )
                setLimit(limit + batchSize)
            }}
          >
            <CommandEmpty>
              {help
                ? "No matching actions."
                : "No matches. Try another search."}
            </CommandEmpty>
            {!!favorites.length && (
              <CommandGroup heading="Favorites">
                {favorites.map(tool)}
              </CommandGroup>
            )}
            {!!recent.length && (
              <CommandGroup heading="Recent tools">
                {recent.map(tool)}
              </CommandGroup>
            )}
            {!!regular.length && (
              <CommandGroup
                data-tool-results
                heading={related ? related.name + " tools" : "Tools"}
              >
                {regular.slice(0, limit).map((t) => tool(t.id))}
              </CommandGroup>
            )}
            {!!commands.length && (
              <CommandGroup heading={help ? "Keyboard shortcuts" : "Actions"}>
                {commands.map((action) =>
                  row(
                    "action-" + action.name,
                    action.name,
                    "",
                    <action.icon />,
                    () => {
                      close()
                      requestAnimationFrame(() => perform(action))
                    },
                    "panel" in action &&
                      action.panel === "shortcuts" &&
                      !l.quickKeys
                      ? undefined
                      : action.keys,
                  ),
                )}
              </CommandGroup>
            )}
            {!!recentFiles.length && (
              <CommandGroup heading="Recent files">
                {recentFiles.map((f) =>
                  row(
                    "file-" + f.key,
                    f.name,
                    fileSize(f.size) +
                      " · " +
                      recentAge(f.at) +
                      " · " +
                      byId.get(f.tool)?.name,
                    <FileBadge file={f} />,
                    () => {
                      close()
                      void reopenFile(f, router.push)
                    },
                  ),
                )}
              </CommandGroup>
            )}
            {!!cats.length && (
              <CommandGroup heading="Categories">
                {cats.map((c) =>
                  row(
                    "category-" + c.id,
                    c.name,
                    descriptions[c.id],
                    <CategoryIcon id={c.id} />,
                    () => go("/" + c.id + "/"),
                  ),
                )}
              </CommandGroup>
            )}
            {global && pages.some((n) => n.toLowerCase().includes(query)) && (
              <CommandGroup heading="Workspace">
                {pages
                  .filter((n) => n.toLowerCase().includes(query))
                  .map((n) =>
                    row(
                      "page-" + n,
                      n,
                      "Open " + n.toLowerCase(),
                      <Navigation />,
                      () => go("/" + n.toLowerCase() + "/"),
                    ),
                  )}
              </CommandGroup>
            )}
          </CommandList>
          <div className="search-foot">
            <span>
              <Kbd>↑</Kbd>
              <Kbd>↓</Kbd> Navigate
            </span>
            <span>
              <Kbd>↵</Kbd> Open
            </span>
            {global && (
              <Button
                size="xs"
                variant="ghost"
                onClick={() => {
                  close()
                  requestAnimationFrame(() => openPanel("shortcuts"))
                }}
              >
                <Keyboard data-icon="inline-start" />
                Shortcuts
              </Button>
            )}
            <small role="status">
              {help
                ? l.quickKeys
                  ? "Press / to search or ? for help"
                  : "Select an action to use it"
                : (query || related ? regular.length : liveIds.length) +
                  " tools"}
            </small>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
