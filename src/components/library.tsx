"use client"
import { GlobalUpload } from "./drop"
import { Shortcut } from "./file-picker"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { byId, collections, searchCatalog } from "@/catalog"
import { liveIds } from "@/core/manifest"
import { dispatch, useLibrary } from "./use-library"
import { Button } from "./ui/button"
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
import { Search, Star, Settings } from "lucide-react"
export function ShellActions() {
  const [open, setOpen] = useState(false),
    [q, setQ] = useState(""),
    l = useLibrary(),
    router = useRouter()
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setOpen((v) => !v)
      }
    }
    window.addEventListener("keydown", key)
    return () => window.removeEventListener("keydown", key)
  }, [])
  useEffect(() => {
    const dark = matchMedia("(prefers-color-scheme: dark)")
    const apply = () =>
      document.documentElement.classList.toggle(
        "dark",
        l.theme === "dark" || (l.theme === "system" && dark.matches),
      )
    apply()
    dark.addEventListener("change", apply)
    return () => dark.removeEventListener("change", apply)
  }, [l.theme])
  const go = (path: string) => {
    setOpen(false)
    setQ("")
    router.push(path)
  }
  const tools = searchCatalog(q)
    .filter((t) => liveIds.includes(t.id))
    .sort(
      (a, b) =>
        Number(l.favorites.includes(b.id)) - Number(l.favorites.includes(a.id)),
    )
    .slice(0, 35)
  return (
    <div className="mast-actions">
      <GlobalUpload />
      <Button
        variant="outline"
        aria-label="Search tools"
        onClick={() => {
          setQ("")
          setOpen(true)
        }}
      >
        <Search data-icon="inline-start" />
        <span className="search-caption">Search tools</span>
        <Shortcut letter="K" />
      </Button>
      <Link href="/settings/" aria-label="Settings">
        <Settings size={19} />
      </Link>
      <Link className="local" href="/privacy/">
        <i />
        Local
      </Link>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>Search the toolkit</DialogTitle>
          <DialogDescription>
            Open a workspace, tool or collection.
          </DialogDescription>
          <Command shouldFilter={false}>
            <CommandInput
              placeholder="Search tools and collections"
              value={q}
              onValueChange={setQ}
            />
            <CommandList>
              <CommandEmpty>No matches.</CommandEmpty>
              <CommandGroup heading="Workspace">
                {["favorites", "recent", "settings", "privacy"]
                  .filter((n) => n.includes(q.toLowerCase()))
                  .map((n) => (
                    <CommandItem
                      key={n}
                      value={"page-" + n}
                      onSelect={() => go("/" + n + "/")}
                    >
                      {n[0].toUpperCase() + n.slice(1)}
                    </CommandItem>
                  ))}
              </CommandGroup>
              <CommandGroup heading="Available tools">
                {tools.map((t) => (
                  <CommandItem
                    key={t.id}
                    value={t.id}
                    onSelect={() => go("/tools/" + t.id + "/")}
                  >
                    {t.name}
                    {l.favorites.includes(t.id) ? " ★" : ""}
                  </CommandItem>
                ))}
              </CommandGroup>
              <CommandGroup heading="Collections">
                {collections
                  .filter((c) => c.name.toLowerCase().includes(q.toLowerCase()))
                  .map((c) => (
                    <CommandItem
                      key={c.id}
                      value={"category-" + c.id}
                      onSelect={() => go("/" + c.id + "/")}
                    >
                      {c.name}
                    </CommandItem>
                  ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>
    </div>
  )
}
export function LibraryActions({ id }: { id: string }) {
  const l = useLibrary(),
    fav = l.favorites.includes(id)
  useEffect(() => {
    dispatch({ type: "visit", id })
  }, [id])
  return (
    <Button
      variant="outline"
      aria-pressed={fav}
      onClick={() => dispatch({ type: "star", id })}
    >
      <Star data-icon="inline-start" fill={fav ? "currentColor" : "none"} />
      {fav ? "Favorited" : "Add to favorites"}
    </Button>
  )
}
export function LibraryPage({
  kind,
}: {
  kind: "recent" | "favorites" | "settings"
}) {
  const l = useLibrary(),
    [confirm, setConfirm] = useState(false)
  return (
    <main id="main">
      <header className="tool-head">
        <p className="eyebrow">YOUR WORKSPACE</p>
        <h1>{kind[0].toUpperCase() + kind.slice(1)}</h1>
      </header>
      {kind === "settings" ? (
        <div className="panel preferences">
          <label className="field">
            Appearance
            <select
              value={l.theme}
              onChange={(e) =>
                dispatch({
                  type: "theme",
                  theme: e.target.value as typeof l.theme,
                })
              }
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
              <option value="system">System</option>
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              checked={l.remember}
              onChange={(e) =>
                dispatch({ type: "remember", value: e.target.checked })
              }
            />{" "}
            Remember recently opened tools
          </label>
          <p className="hint">
            Turning this off clears tool history. Files and pasted text are
            never saved.
          </p>
          <div className="toolbar">
            <Button
              variant="outline"
              onClick={() => dispatch({ type: "clearHistory" })}
            >
              Clear tool history
            </Button>
            <Button variant="destructive" onClick={() => setConfirm(true)}>
              Erase local data
            </Button>
          </div>
          <Link className="underline" href="/privacy/">
            Privacy details
          </Link>
          <Dialog open={confirm} onOpenChange={setConfirm}>
            <DialogContent>
              <DialogTitle>Erase local toolkit data?</DialogTitle>
              <DialogDescription>
                This clears favorites, tool history and preferences in this
                browser. Your original files stay on your device.
              </DialogDescription>
              <div className="toolbar">
                <Button variant="outline" onClick={() => setConfirm(false)}>
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => {
                    dispatch({ type: "erase" })
                    setConfirm(false)
                  }}
                >
                  Erase everything
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      ) : (
        <>
          <p className="hint">
            {kind === "recent"
              ? "Recently opened tools in this browser."
              : "Tools you have starred in this browser."}
          </p>
          <div className="tile-grid library-grid">
            {l[kind]
              .filter((id) => byId.has(id) && liveIds.includes(id))
              .map((id) => {
                const t = byId.get(id)!
                return (
                  <Link
                    key={id}
                    href={"/tools/" + id + "/"}
                    className="tile launch"
                  >
                    <span className="chip">{t.owner}</span>
                    <h3>{t.name}</h3>
                    <p>{t.summary}</p>
                  </Link>
                )
              })}
          </div>
          {!l[kind].length && (
            <div className="empty">
              <h2>
                {kind === "favorites" ? "No favorites yet" : "No recent tools"}
              </h2>
              <p>
                {kind === "favorites"
                  ? "Star a tool from its workspace to keep it here."
                  : "Open a tool to start your local history."}
              </p>
              <Link className="underline" href="/">
                Browse tools
              </Link>
            </div>
          )}
        </>
      )}
    </main>
  )
}
