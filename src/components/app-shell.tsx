"use client"
import { HeaderLinks } from "./header-links"
import { CategoryMenu } from "./category-menu"
import { useSidebarSpring } from "./use-sidebar-spring"
import { GlobalUpload, OpenFilesButton } from "./drop"
import { useState } from "react"
import { usePathname } from "next/navigation"
import Link from "next/link"
import {
  Home,
  Search,
  Clock,
  Star,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  Mail,
  Shield,
  Settings,
} from "lucide-react"
import { collections, byId } from "@/catalog"
import { liveIds } from "@/core/manifest"
import { dispatch, useLibrary } from "./use-library"
import { openPanel } from "./shortcuts"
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
  const library = useLibrary(),
    [active, setActive] = useState<string | null>(null)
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
            aria-label={String(name)}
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
      {collections.map((c) => (
        <CategoryMenu
          key={c.id}
          c={c}
          current={c.id === owner}
          active={active}
          setActive={setActive}
          onNavigate={close}
        />
      ))}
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
  const shell = useSidebarSpring(small)
  return (
    <div
      ref={shell}
      className={
        "app-shell" + (small ? " rail-small" : "") + (tool ? " is-tool" : "")
      }
    >
      <aside className="app-sidebar" aria-label="App navigation">
        <div className="brand-row">
          <Link
            href="/"
            aria-label="Local Toolkit home"
            aria-hidden={small || undefined}
            tabIndex={small ? -1 : undefined}
            className="brand"
          >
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
            data-sidebar-toggle
            aria-keyshortcuts="Alt+b"
            title={
              small
                ? "Expand navigation (Alt+B)"
                : "Collapse navigation (Alt+B)"
            }
            aria-label={small ? "Expand navigation" : "Collapse navigation"}
            onClick={() => dispatch({ type: "collapsed", value: !small })}
          >
            {small ? <PanelLeftOpen /> : <PanelLeftClose />}
          </Button>
        </div>
        <ShellActions />
        <NavContents key={path} path={path} />
        <div className="rail-foot">
          <Link href="/contact/" aria-label="Contact" title="Contact">
            <Mail />
            <span>Contact</span>
          </Link>
          <Link href="/privacy/" aria-label="Privacy" title="Privacy">
            <Shield />
            <span>Privacy</span>
          </Link>
          <Link href="/settings/" title="Settings" aria-label="Settings">
            <Settings />
            <span>Settings</span>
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
              {tool && <HeaderLinks />}
            </SheetHeader>
            <Button
              variant="outline"
              onClick={() => {
                setMenu(false)
                openPanel("search")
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
          size="icon-sm"
          aria-label="Search tools"
          variant="ghost"
          onClick={() => openPanel("search")}
        >
          <Search />
        </Button>
        <OpenFilesButton />
      </div>
      <GlobalUpload />
      <div className="app-page">
        {!tool && (
          <header className="page-bar">
            <span>{pageTitles[path] ?? "Page not found"}</span>
            <span className="desktop-upload">
              <OpenFilesButton />
            </span>
            {path !== "/404/" && <HeaderLinks />}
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
