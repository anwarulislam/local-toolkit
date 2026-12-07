"use client"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { CornerDownLeft, Navigation } from "lucide-react"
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
  career: "Explore career opportunities.",
}
const pages = ["Recent", "Favorites", "Settings", "Privacy", "Contact"]
export function SearchPalette({
  library: l,
  close,
}: {
  library: Library
  close: () => void
}) {
  const router = useRouter(),
    [q, setQ] = useState(""),
    query = q.toLowerCase().trim()
  const tools = searchCatalog(q).filter((t) => liveIds.includes(t.id))
  const favorites = l.favorites.filter((id) => tools.some((t) => t.id === id))
  const recentFiles = l.files.filter(
    (f) =>
      liveIds.includes(f.tool) &&
      (f.name + " " + (byId.get(f.tool)?.name ?? ""))
        .toLowerCase()
        .includes(query),
  )
  const cats = collections.filter((c) =>
    (c.name + " tools").toLowerCase().includes(query),
  )
  const rank = (id: string) =>
    l.recent.includes(id) ? l.recent.indexOf(id) : Infinity
  const regular = tools
    .filter((t) => !favorites.includes(t.id))
    .sort(
      (a, b) =>
        Number(b.name.toLowerCase() === query) -
          Number(a.name.toLowerCase() === query) ||
        Number(b.name.toLowerCase().startsWith(query)) -
          Number(a.name.toLowerCase().startsWith(query)) ||
        rank(a.id) - rank(b.id),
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
  ) {
    return (
      <CommandItem key={key} value={key} onSelect={act}>
        {icon}
        <span className="result-copy">
          <strong>{name}</strong>
          <small>{summary}</small>
        </span>
        <CornerDownLeft aria-hidden className="selected-return" />
      </CommandItem>
    )
  }
  function tool(id: string) {
    const t = byId.get(id)!
    return row("tool-" + id, t.name, t.summary, <ToolIcon id={id} />, () =>
      go("/tools/" + id + "/"),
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
        <DialogTitle className="sr-only">Search Local Toolkit</DialogTitle>
        <DialogDescription className="sr-only">
          Search tools, collections, recent files and workspace pages.
        </DialogDescription>
        <Command label="Search Local Toolkit" shouldFilter={false} loop>
          <div className="search-entry">
            <CommandInput
              value={q}
              onValueChange={setQ}
              placeholder="Search tools, categories, recent files…"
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
          <CommandList>
            <CommandEmpty>
              No matches. Try a tool name, category or filename.
            </CommandEmpty>
            {!!favorites.length && (
              <CommandGroup heading="Favorites">
                {favorites.map(tool)}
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
            {!!regular.length && (
              <CommandGroup heading="Tools">
                {regular.map((t) => tool(t.id))}
              </CommandGroup>
            )}
            {pages.some((n) => n.toLowerCase().includes(query)) && (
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
            <small>{liveIds.length} tools · runs locally</small>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
