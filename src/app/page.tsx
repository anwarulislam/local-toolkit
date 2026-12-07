import { Drop } from "@/components/drop"
import { Catalog } from "@/components/catalog"
import { collections, tools } from "@/catalog"
import { liveIds } from "@/core/manifest"
import Link from "next/link"
export default function Home() {
  return (
    <main id="main">
      <section className="hero">
        <p className="eyebrow">TOOL LIBRARY / OVERVIEW</p>
        <h1>
          Your browser
          <br />
          workbench<span>.</span>
        </h1>
        <p>Choose a tool to work with files and text on your device.</p>
        <div className="metrics">
          <span>
            <b>{liveIds.length}</b> available
          </span>
          <span>
            <b>{tools.length}</b> cataloged
          </span>
          <span>
            <b>{collections.length}</b> collections
          </span>
        </div>
      </section>
      <Drop />
      <nav aria-label="Browse collections" className="categories">
        {collections.map((c) => (
          <Link key={c.id} href={"/" + c.id + "/"}>
            {c.name}
          </Link>
        ))}
      </nav>
      <Catalog />
    </main>
  )
}
