"use client"
import { Shortcut } from "./file-picker"
import { useEffect, useRef, useState } from "react"
import { SearchPalette } from "./command-palette"
import { shortcutFor, perform, type Panel } from "./shortcuts"
import { usePathname } from "next/navigation"
import Link from "next/link"
import { dispatch, useLibrary } from "./use-library"
import { Button } from "./ui/button"
import { LibrarySections } from "./library-views"
import { Search, Star, Settings, Keyboard } from "lucide-react"
export function ShellActions() {
  const [panel, setPanel] = useState<Panel | null>(null),
    path = usePathname(),
    l = useLibrary()
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (!l.quickKeys && (e.key === "/" || e.key === "?")) return
      const action = shortcutFor(e)
      if (!action) return
      if (panel) {
        if ("panel" in action && action.panel === "search") {
          e.preventDefault()
          setPanel(panel === "search" ? null : "search")
        }
        return
      }
      if (
        document.querySelector(
          '[role="dialog"],[role="alertdialog"],[role="listbox"]',
        )
      )
        return
      perform(action, e)
    }
    const show = (e: Event) =>
      setPanel((e as CustomEvent<Panel>).detail || "search")
    window.addEventListener("toolkit-search", show)
    window.addEventListener("keydown", key)
    return () => {
      window.removeEventListener("keydown", key)
      window.removeEventListener("toolkit-search", show)
    }
  }, [panel, l.quickKeys])
  useEffect(() => setPanel(null), [path])
  useEffect(() => {
    const dark = matchMedia("(prefers-color-scheme: dark)")
    const apply = () => {
      document.documentElement.dataset.palette = l.palette
      document.documentElement.classList.toggle(
        "dark",
        l.theme === "dark" || (l.theme === "system" && dark.matches),
      )
    }
    apply()
    dark.addEventListener("change", apply)
    return () => dark.removeEventListener("change", apply)
  }, [l.theme, l.palette])
  return (
    <div className="mast-actions">
      <Button
        variant="outline"
        size={l.collapsed ? "icon" : "default"}
        title="Search tools (Ctrl or ⌘ K)"
        aria-keyshortcuts={
          l.quickKeys ? "Control+k Meta+k /" : "Control+k Meta+k"
        }
        aria-label="Search tools"
        onClick={() => {
          setPanel("search")
        }}
      >
        <Search data-icon="inline-start" />
        {!l.collapsed && (
          <>
            <span className="search-caption">Search tools</span>
            <Shortcut letter="K" />
          </>
        )}
      </Button>
      <Button
        size="icon"
        variant="ghost"
        title={l.quickKeys ? "Keyboard shortcuts (?)" : "Keyboard shortcuts"}
        aria-label="Keyboard shortcuts"
        aria-keyshortcuts={l.quickKeys ? "Shift+/" : undefined}
        onClick={() => setPanel("shortcuts")}
      >
        <Keyboard />
      </Button>
      <Link href="/settings/" aria-label="Settings">
        <Settings size={19} />
      </Link>
      <Link className="local" href="/privacy/">
        <i />
        Local
      </Link>
      {panel && (
        <SearchPalette
          key={panel}
          mode={panel}
          library={l}
          close={() => setPanel(null)}
        />
      )}
    </div>
  )
}
export function LibraryActions({
  id,
  compact = false,
}: {
  id: string
  compact?: boolean
}) {
  const l = useLibrary(),
    fav = l.favorites.includes(id)
  const recorded = useRef("")
  useEffect(() => {
    if (recorded.current === id) return
    recorded.current = id
    dispatch({ type: "visit", id, at: Date.now() })
  }, [id])
  return (
    <Button
      variant="outline"
      size={compact ? "icon-sm" : "default"}
      aria-label={fav ? "Remove from favorites" : "Add to favorites"}
      data-favorite
      title={(fav ? "Remove from favorites" : "Add to favorites") + " (Alt+S)"}
      aria-keyshortcuts="Alt+s"
      aria-pressed={fav}
      onClick={() => dispatch({ type: "star", id })}
    >
      <Star data-icon="inline-start" fill={fav ? "currentColor" : "none"} />
      {!compact && (fav ? "Favorited" : "Add to favorites")}
    </Button>
  )
}
export function LibraryPage({ kind }: { kind: "recent" | "favorites" }) {
  return (
    <main id="main">
      <header className="tool-head">
        <p className="eyebrow">YOUR WORKSPACE</p>
        <h1>{kind === "favorites" ? "Your tools" : "Recent"}</h1>
      </header>
      <LibrarySections kind={kind} />
    </main>
  )
}
