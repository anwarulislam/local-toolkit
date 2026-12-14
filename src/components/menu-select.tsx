"use client"
import { useMemo, useRef, useState, useImperativeHandle, type Ref } from "react"
import { Combobox as Primitive } from "@base-ui/react/combobox"
import { useVirtualizer } from "@tanstack/react-virtual"
import { Search } from "lucide-react"
import { Button } from "./ui/button"
import { InputGroupAddon } from "./ui/input-group"
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxList,
  ComboboxItem,
  ComboboxEmpty,
  ComboboxTrigger,
} from "./ui/combobox"

type Option = { value: string; label: string }
type Item = Option & { name: string; code: string }
type Scroller = { scrollToIndex: (index: number) => void }

function normalize(text: string) {
  return text
    .normalize("NFKD")
    .replace(/\p{Mark}/gu, "")
    .toLowerCase()
}

// Keep even very large lists (time zones, table columns) fully navigable.
function LongList({ scroller }: { scroller: Ref<Scroller> }) {
  const items = Primitive.useFilteredItems<Item>()
  const list = useRef<HTMLDivElement>(null)
  const rows = useVirtualizer({
    count: items.length,
    getScrollElement: () => list.current,
    estimateSize: () => 36,
    overscan: 6,
  })
  useImperativeHandle(scroller, () => rows, [rows])
  return (
    <ComboboxList ref={list}>
      <div className="relative" style={{ height: rows.getTotalSize() }}>
        {rows.getVirtualItems().map(({ index, start, size }) => {
          const item = items[index]
          return (
            <ComboboxItem
              key={item.value}
              value={item}
              index={index}
              aria-posinset={index + 1}
              aria-setsize={items.length}
              title={item.label}
              className="absolute top-0"
              style={{ height: size, transform: "translateY(" + start + "px)" }}
            >
              <span className="truncate">{item.label}</span>
            </ComboboxItem>
          )
        })}
      </div>
    </ComboboxList>
  )
}

export function MenuSelect({
  id,
  label,
  value,
  options,
  change,
  disabled,
}: {
  disabled?: boolean
  id?: string
  label: string
  value: string
  options: readonly (string | Option)[]
  change: (v: string) => void
}) {
  const items = useMemo(
    () =>
      options.map((option) => {
        const o =
          typeof option === "string" ? { value: option, label: option } : option
        const name = normalize(o.label)
        return {
          ...o,
          name,
          code: o.label === o.value ? name : normalize(o.value),
        }
      }),
    [options],
  )
  const selected = items.find((o) => o.value === value) ?? null
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const matches = useMemo(() => {
    const q = normalize(query).trim()
    if (!q) return items
    const words = q.split(/\s+/)
    const exact: Item[] = [],
      prefixes: Item[] = [],
      partial: Item[] = []
    for (const item of items) {
      const { name, code } = item
      if (name === q || code === q) exact.push(item)
      else if (name.startsWith(q) || code.startsWith(q)) prefixes.push(item)
      else if (
        words.every((word) => name.includes(word) || code.includes(word))
      )
        partial.push(item)
    }
    return [...exact, ...prefixes, ...partial]
  }, [items, query])
  const scroller = useRef<Scroller>(null)
  const long = items.length > 80
  return (
    <Combobox<Item>
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setQuery("")
      }}
      disabled={disabled}
      items={items}
      filteredItems={matches}
      value={selected}
      isItemEqualToValue={(a, b) => a.value === b.value}
      autoHighlight
      inputValue={query}
      onInputValueChange={setQuery}
      virtualized={long}
      onItemHighlighted={(_, { index, reason }) => {
        if (index >= 0 && reason !== "pointer")
          scroller.current?.scrollToIndex(index)
      }}
      onValueChange={(v) => {
        if (v && v.value !== value) change(v.value)
      }}
    >
      <ComboboxTrigger
        id={id}
        aria-label={label}
        aria-description={selected?.label || value || undefined}
        title={selected?.label || value || label}
        onKeyDown={(e) => {
          if (
            open ||
            e.nativeEvent.isComposing ||
            e.ctrlKey ||
            e.metaKey ||
            e.altKey ||
            e.key.length !== 1 ||
            !e.key.trim()
          )
            return
          // Typing on the trigger starts a search without committing a new value.
          e.preventBaseUIHandler()
          e.preventDefault()
          setQuery(e.key)
          setOpen(true)
        }}
        render={
          <Button
            variant="outline"
            className="w-full min-w-0 shrink justify-between"
          />
        }
      >
        <span className="truncate">
          {selected?.label || value || "Choose…"}
        </span>
      </ComboboxTrigger>
      <ComboboxContent aria-label={label + " options"} className="min-w-56">
        <ComboboxInput
          aria-label={"Search " + label}
          placeholder="Search options…"
          showTrigger={false}
          showClear={!!query}
          spellCheck={false}
        >
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
        </ComboboxInput>
        <ComboboxEmpty>No matching options</ComboboxEmpty>
        {long ? (
          <LongList scroller={scroller} />
        ) : (
          <ComboboxList>
            {(item: Item) => (
              <ComboboxItem key={item.value} value={item}>
                {item.label}
              </ComboboxItem>
            )}
          </ComboboxList>
        )}
        <span role="status" className="sr-only">
          {matches.length} options
        </span>
      </ComboboxContent>
    </Combobox>
  )
}
