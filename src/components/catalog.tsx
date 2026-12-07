"use client"
import { useMemo, useState } from "react"
import Link from "next/link"
import { ArrowUpRight, Search, Layers3 } from "lucide-react"
import { collections, searchCatalog } from "@/catalog"
import { liveIds } from "@/core/manifest"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
export function Catalog({ category }: { category?: string }) {
  const [query, setQuery] = useState(""),
    [scope, setScope] = useState<"live" | "all">("live")
  const cat = collections.find((c) => c.id === category)
  const result = useMemo(
    () =>
      searchCatalog(query, category)
        .filter((t) => scope === "all" || liveIds.includes(t.id))
        .sort(
          (a, b) =>
            Number(liveIds.includes(b.id)) - Number(liveIds.includes(a.id)),
        ),
    [query, category, scope],
  )
  return (
    <section id="directory" className="directory">
      <header className="section-title">
        <div>
          <p className="eyebrow">DIRECTORY</p>
          <h2>{cat ? cat.name + " collection" : "Find a tool"}</h2>
        </div>
        <span className="count">
          {result.length} {result.length === 1 ? "entry" : "entries"}
        </span>
      </header>
      <div className="filters">
        <label className="searchbox">
          <Search size={18} />
          <Input
            type="search"
            aria-label="Search tools"
            placeholder="Search by name or task"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <div className="flex gap-1">
          <Button
            variant={scope === "live" ? "default" : "outline"}
            aria-pressed={scope === "live"}
            onClick={() => setScope("live")}
          >
            Available
          </Button>
          <Button
            variant={scope === "all" ? "default" : "outline"}
            aria-pressed={scope === "all"}
            onClick={() => setScope("all")}
          >
            Full catalog
          </Button>
        </div>
      </div>
      {!result.length && (
        <div className="empty">
          <Layers3 />
          <h3>{query ? "No matching tools" : "No tools available here yet"}</h3>
          <p>Explore the full catalog or try another search.</p>
          <Button
            variant="outline"
            onClick={() => {
              setScope("all")
              setQuery("")
            }}
          >
            Show full catalog
          </Button>
        </div>
      )}
      <div className="tile-grid">
        {result.map((t) => {
          const live = liveIds.includes(t.id)
          const content = (
            <>
              <div className="tile-top">
                <span className="chip">{t.owner}</span>
                {live ? <ArrowUpRight size={18} /> : <small>Planned</small>}
              </div>
              <h3>{t.name}</h3>
              <p>{t.summary}</p>
            </>
          )
          return live ? (
            <Link
              className="tile launch"
              href={"/tools/" + t.id + "/"}
              key={t.id}
            >
              {content}
            </Link>
          ) : (
            <article className="tile planned" key={t.id}>
              {content}
            </article>
          )
        })}
      </div>
    </section>
  )
}
