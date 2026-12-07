"use client"
import { ToolIcon } from "@/components/tool-icon"
import { useMemo, useState } from "react"
import Link from "next/link"
import { ArrowUpRight, Search, Layers3 } from "lucide-react"
import { collections, searchCatalog } from "@/catalog"
import { liveIds } from "@/core/manifest"
import { InputGroup, InputGroupAddon, InputGroupInput } from "./ui/input-group"
import { Badge } from "./ui/badge"
import { ToggleGroup, ToggleGroupItem } from "./ui/toggle-group"
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
  EmptyContent,
} from "./ui/empty"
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
        <InputGroup className="max-w-lg">
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            aria-label="Search tools"
            placeholder="Search by name or task"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </InputGroup>
        <ToggleGroup
          aria-label="Directory scope"
          value={[scope]}
          variant="outline"
          onValueChange={(v) => {
            if (v[0] === "live" || v[0] === "all") setScope(v[0])
          }}
        >
          <ToggleGroupItem value="live">Available</ToggleGroupItem>
          <ToggleGroupItem value="all">Full catalog</ToggleGroupItem>
        </ToggleGroup>
      </div>
      {!result.length && (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Layers3 />
            </EmptyMedia>
            <EmptyTitle role="heading" aria-level={3}>
              {query ? "No matching tools" : "No tools available here yet"}
            </EmptyTitle>
            <EmptyDescription>
              Explore the full catalog or try another search.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button
              variant="outline"
              onClick={() => {
                setScope("all")
                setQuery("")
              }}
            >
              Show full catalog
            </Button>
          </EmptyContent>
        </Empty>
      )}
      <div className="tile-grid">
        {result.map((t) => {
          const live = liveIds.includes(t.id)
          const content = (
            <>
              <div className="tile-top">
                <span className="tool-inline">
                  <ToolIcon id={t.id} />
                  <Badge variant="secondary">{t.owner}</Badge>
                </span>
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
