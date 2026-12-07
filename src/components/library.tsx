"use client"
import { Shortcut } from "./file-picker"
import { useEffect, useRef, useState } from "react"
import { SearchPalette } from "./command-palette"
import Link from "next/link"
import { dispatch, useLibrary } from "./use-library"
import { Button } from "./ui/button"
import { LibrarySections } from "./library-views"
import { Search, Star, Settings } from "lucide-react"
export function ShellActions() {
  const [open, setOpen] = useState(false),
    l = useLibrary()
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setOpen((v) => !v)
      }
    }
    const show = () => setOpen(true)
    window.addEventListener("toolkit-search", show)
    window.addEventListener("keydown", key)
    return () => {
      window.removeEventListener("keydown", key)
      window.removeEventListener("toolkit-search", show)
    }
  }, [])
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
        title="Search tools"
        aria-label="Search tools"
        onClick={() => {
          setOpen(true)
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
      <Link href="/settings/" aria-label="Settings">
        <Settings size={19} />
      </Link>
      <Link className="local" href="/privacy/">
        <i />
        Local
      </Link>
      {open && <SearchPalette library={l} close={() => setOpen(false)} />}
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
