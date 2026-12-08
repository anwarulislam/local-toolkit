import { pageMetadata } from "@/core/site"
import { ToolIcon } from "@/components/tool-icon"
import { LibrarySections } from "@/components/library-views"
import { Drop } from "@/components/drop"
import { Catalog } from "@/components/catalog"

import { collections, byId } from "@/catalog"
import { liveIds } from "@/core/manifest"
import { ArrowUpRight } from "lucide-react"
import Link from "next/link"
const shortcuts = [
  "screenshot-studio",
  "image-compress",
  "image-resize",
  "pdf-merge",
  "json-formatter",
  "word-counter",
  "file-inspector",
  "tone-generator",
]
export const metadata = pageMetadata("/")
export default function Home() {
  return (
    <main id="main">
      <div className="dashboard-lead">
        <div className="dashboard-intro">
          <p className="eyebrow">
            <i className="local-dot" /> Local Toolkit
          </p>
          <h1>
            Your everyday
            <br />
            toolkit<span>.</span>
          </h1>
          <h2>
            Right on <mark>your device.</mark>
          </h2>
          <p>
            Resize an image, merge PDFs or clean up a spreadsheet. Open a file
            to see which tools can work with it.
          </p>
          <p className="muted-copy">
            {liveIds.length} available tools across the library. No account
            required.
          </p>
          <Drop />
        </div>
        <section className="quick-directory" aria-labelledby="quick-title">
          <header>
            <p className="eyebrow">Tool library</p>
            <h2 id="quick-title">Quick actions</h2>
          </header>
          <div>
            {shortcuts
              .filter((id) => liveIds.includes(id))
              .map((id) => {
                const t = byId.get(id)!
                return (
                  <Link key={id} href={"/tools/" + id + "/"}>
                    <ToolIcon id={id} />
                    <span>
                      <strong>{t.name}</strong>
                      <small>{t.summary}</small>
                    </span>
                    <ArrowUpRight />
                  </Link>
                )
              })}
          </div>
          <Link className="directory-footer" href="#directory">
            Browse all available tools <ArrowUpRight size={16} />
          </Link>
        </section>
      </div>
      <nav aria-label="Browse collections" className="categories">
        {collections.map((c) => (
          <Link key={c.id} href={"/" + c.id + "/"}>
            {c.name}
          </Link>
        ))}
      </nav>
      <div className="library-shelves">
        <LibrarySections kind="recent" compact />
        <LibrarySections kind="favorites" compact />
      </div>
      <Catalog />
    </main>
  )
}
