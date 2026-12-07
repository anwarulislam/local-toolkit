"use client"
import { CategoryIcon, ToolIcon } from "@/components/tool-icon"
import { useState } from "react"
import { usePathname } from "next/navigation"
import Link from "next/link"
import {
  Home,
  Clock,
  Star,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  FolderOpen,
  Settings,
} from "lucide-react"
import { collections, byId } from "@/catalog"
import { liveIds } from "@/core/manifest"
import { dispatch, useLibrary } from "./use-library"
import { Search } from "lucide-react"
import { ShellActions } from "./library"
import { Button } from "./ui/button"
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
  SheetHeader,
  SheetTrigger,
} from "./ui/sheet"

function NavContents({ path, close }: { path: string; close?: () => void }) {
  const library = useLibrary()
  const slug = path.split("/")[2],
    owner = byId.get(slug)?.owner ?? path.split("/")[1]
  return (
    <nav className="app-links" aria-label="Tool library">
      {[
        [Home, "Home", "/"],
        [Clock, "Recent", "/recent/"],
        [Star, "Favorites", "/favorites/"],
      ].map(([Icon, name, url]) => {
        const I = Icon as typeof Home
        return (
          <Link
            href={String(url)}
            key={String(url)}
            onClick={close}
            title={String(name)}
            aria-current={path === url ? "page" : undefined}
          >
            <I />
            <span>{String(name)}</span>
            {name === "Favorites" && library.favorites.length > 0 && (
              <small>{library.favorites.length}</small>
            )}
          </Link>
        )
      })}
      <p className="rail-label">Tools</p>
      {collections.map((c) => {
        const current = c.id === owner
        return (
          <div key={c.id}>
            <Link
              href={"/" + c.id + "/"}
              title={c.name}
              onClick={close}
              className={current ? "current-collection" : ""}
              aria-current={path === "/" + c.id + "/" ? "page" : undefined}
            >
              <CategoryIcon id={c.id} />
              <span>{c.name}</span>
              <small>{c.ids.length}</small>
            </Link>
            {current && (
              <div className="rail-shortcuts">
                {[
                  ...new Set([
                    ...c.ids.filter((id) => liveIds.includes(id)).slice(0, 3),
                    ...(byId.has(slug) ? [slug] : []),
                  ]),
                ].map((id) => (
                  <Link
                    href={"/tools/" + id + "/"}
                    key={id}
                    onClick={close}
                    aria-current={id === slug ? "page" : undefined}
                  >
                    <ToolIcon id={id} />
                    {byId.get(id)?.name}
                  </Link>
                ))}
                <Link href={"/" + c.id + "/"} onClick={close}>
                  All {c.ids.length} →
                </Link>
              </div>
            )}
          </div>
        )
      })}
    </nav>
  )
}
const pageTitles: Record<string, string> = {
  "/": "Dashboard",
  "/settings/": "Settings",
  "/contact/": "Contact",
  "/privacy/": "Privacy",
  "/recent/": "Recent",
  "/favorites/": "Favorites",
  ...Object.fromEntries(collections.map((c) => ["/" + c.id + "/", c.name])),
}
const knownPaths = new Set([
  ...Object.keys(pageTitles),
  ...liveIds.map((id) => "/tools/" + id + "/"),
])
export function AppShell({ children }: { children: React.ReactNode }) {
  const requested = usePathname().replace(/\/?$/, "/"),
    path = knownPaths.has(requested) ? requested : "/404/",
    tool = path.startsWith("/tools/"),
    small = useLibrary().collapsed,
    [menu, setMenu] = useState(false)
  return (
    <div
      className={
        "app-shell" + (small ? " rail-small" : "") + (tool ? " is-tool" : "")
      }
    >
      <aside className="app-sidebar" aria-label="App navigation">
        <div className="brand-row">
          <Link href="/" aria-label="Local Toolkit home" className="brand">
            <img
              className="brand-mark"
              src="/local-toolkit.svg"
              alt=""
              width={32}
              height={32}
            />
            <span>Local Toolkit</span>
          </Link>
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={small ? "Expand navigation" : "Collapse navigation"}
            onClick={() => dispatch({ type: "collapsed", value: !small })}
          >
            {small ? <PanelLeftOpen /> : <PanelLeftClose />}
          </Button>
        </div>
        <ShellActions />
        <NavContents path={path} />
        <div className="rail-foot">
          <Link href="/contact/">Contact</Link>
          <Link href="/privacy/">Privacy</Link>
          <Link href="/settings/" title="Settings">
            <Settings />
            Settings
          </Link>
        </div>
      </aside>
      <div className="mobile-navigation">
        <Sheet open={menu} onOpenChange={setMenu}>
          <SheetTrigger
            render={
              <Button
                aria-label="Browse navigation"
                size="icon-sm"
                variant="ghost"
              />
            }
          >
            <Menu />
          </SheetTrigger>
          <SheetContent side="left" className="overflow-y-auto">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                <img src="/local-toolkit.svg" alt="" width={28} height={28} />
                Local Toolkit
              </SheetTitle>
              <SheetDescription>Browse tools and collections</SheetDescription>
            </SheetHeader>
            <Button
              variant="outline"
              onClick={() => {
                setMenu(false)
                window.dispatchEvent(new Event("toolkit-search"))
              }}
            >
              <Search />
              Search tools
            </Button>
            <NavContents path={path} close={() => setMenu(false)} />
            <Link href="/contact/" onClick={() => setMenu(false)}>
              Contact
            </Link>
            <Link href="/settings/" onClick={() => setMenu(false)}>
              Settings
            </Link>
          </SheetContent>
        </Sheet>
        <Button
          aria-label="Open files"
          size="icon-sm"
          variant="ghost"
          onClick={() =>
            window.dispatchEvent(new Event("toolkit-global-upload"))
          }
        >
          <FolderOpen />
        </Button>
      </div>
      <div className="app-page">
        {!tool && (
          <header className="page-bar">
            <span>{pageTitles[path] ?? "Page not found"}</span>
            <Link href="/privacy/" className="local-pill">
              ● Local
            </Link>
          </header>
        )}
        {tool ? (
          children
        ) : (
          <div className="reading-pane">
            {children}
            <footer>
              Local Toolkit <span>Built for local processing</span>
            </footer>
          </div>
        )}
      </div>
    </div>
  )
}
