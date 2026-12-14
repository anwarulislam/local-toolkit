"use client"
import { ToolIcon } from "@/components/tool-icon"
import { useMemo, useRef, useState } from "react"
import Link from "next/link"
import { Search, Layers3 } from "lucide-react"
import { collections, searchCatalog } from "@/catalog"
import { liveIds } from "@/core/manifest"
import { InputGroup, InputGroupAddon, InputGroupInput } from "./ui/input-group"
import { Badge } from "./ui/badge"
import { MenuSelect } from "./menu-select"
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
  EmptyContent,
} from "./ui/empty"
import { Button } from "./ui/button"

const available = new Set(liveIds)
const categories = [
  { value: "", label: "All categories" },
  ...collections
    .filter((c) => c.ids.length)
    .map((c) => ({ label: c.name, value: c.id })),
]
const batchSize = 36

export function Catalog({ category }: { category?: string }) {
  const [query, setQuery] = useState("")
  const [scope, setScope] = useState(category ?? "")
  const [limit, setLimit] = useState(batchSize)
  const first = useRef<HTMLAnchorElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const grid = useRef<HTMLDivElement>(null)
  const cat = collections.find((c) => c.id === category)
  const result = useMemo(
    () => searchCatalog(query, scope).filter((t) => available.has(t.id)),
    [query, scope],
  )
  function search(value: string) {
    setQuery(value)
    setLimit(batchSize)
  }
  function showMore(count: number) {
    setLimit(count)
    requestAnimationFrame(() => {
      const next = grid.current?.children[limit]
      if (next instanceof HTMLElement) next.focus()
    })
  }
  return (
    <section id="directory" className="directory">
      <header className="section-title">
        <div>
          <p className="eyebrow">DIRECTORY</p>
          <h2>{cat ? cat.name + " collection" : "Find a tool"}</h2>
        </div>
        <span className="count" role="status">
          {result.length} {result.length === 1 ? "tool" : "tools"}
        </span>
      </header>
      <div className="filters">
        <InputGroup className="max-w-lg">
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            ref={input}
            type="search"
            aria-label="Search tools"
            placeholder="Search by name or task"
            value={query}
            onChange={(e) => search(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.nativeEvent.isComposing ||
                e.altKey ||
                e.ctrlKey ||
                e.metaKey ||
                !first.current
              )
                return
              if (e.key === "ArrowDown") {
                e.preventDefault()
                first.current.focus()
              } else if (e.key === "Enter" && query.trim()) {
                e.preventDefault()
                first.current.click()
              }
            }}
          />
        </InputGroup>
        {!cat && (
          <div className="w-full sm:w-52">
            <MenuSelect
              label="Category"
              value={scope}
              options={categories}
              change={(v) => {
                setScope(v)
                setLimit(batchSize)
              }}
            />
          </div>
        )}
      </div>
      {!result.length && (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Layers3 />
            </EmptyMedia>
            <EmptyTitle role="heading" aria-level={3}>
              No matching tools
            </EmptyTitle>
            <EmptyDescription>
              Try a shorter name or a different task.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button
              variant="outline"
              onClick={() => {
                setScope(category ?? "")
                search("")
                input.current?.focus()
              }}
            >
              Clear filters
            </Button>
          </EmptyContent>
        </Empty>
      )}
      <div className="tile-grid" ref={grid}>
        {result.slice(0, limit).map((t, i) => (
          <Link
            ref={i === 0 ? first : undefined}
            className="tile launch"
            href={"/tools/" + t.id + "/"}
            prefetch={false}
            key={t.id}
          >
            <div className="tile-top">
              <ToolIcon id={t.id} />
              <Badge variant="secondary">{t.owner}</Badge>
            </div>
            <h3>{t.name}</h3>
            <p>{t.summary}</p>
          </Link>
        ))}
      </div>
      {result.length > limit && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <Button variant="outline" onClick={() => showMore(limit + batchSize)}>
            Show {Math.min(batchSize, result.length - limit)} more
          </Button>
          <Button variant="ghost" onClick={() => showMore(result.length)}>
            {!scope && !query ? "Full catalog" : "Show all matches"}
          </Button>
        </div>
      )}
    </section>
  )
}
