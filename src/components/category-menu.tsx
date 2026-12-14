"use client"
import { useRef, useState, type RefObject } from "react"
import { Button } from "./ui/button"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ChevronRight } from "lucide-react"
import { collections, byId, searchCatalog } from "@/catalog"
import { liveIds } from "@/core/manifest"
import { CategoryIcon, ToolIcon } from "./tool-icon"
import {
  Command,
  CommandInput,
  CommandItem,
  CommandGroup,
  CommandList,
  CommandEmpty,
} from "./ui/command"
import { Popover, PopoverTrigger, PopoverContent } from "./ui/popover"
import { ActionArrow } from "./action-arrow"
const live = new Set(liveIds)
type Collection = (typeof collections)[number]
function Results({
  c,
  close,
  input,
}: {
  c: Collection
  close: () => void
  input: RefObject<HTMLInputElement | null>
}) {
  const router = useRouter(),
    [query, setQuery] = useState(""),
    ids = (
      query.trim() ? searchCatalog(query, c.id).map((t) => t.id) : c.ids
    ).filter((id) => live.has(id))
  return (
    <>
      <Command label={c.name + " tools"} loop shouldFilter={false}>
        <CommandInput
          ref={input}
          value={query}
          onValueChange={setQuery}
          autoFocus
          aria-label={"Search " + c.name + " tools"}
          placeholder={"Search " + c.name.toLowerCase() + " tools…"}
        />
        <CommandList>
          <CommandEmpty>No matching tools. Try another search.</CommandEmpty>
          <CommandGroup>
            {ids.map((id) => {
              const t = byId.get(id)!
              return (
                <CommandItem
                  key={id}
                  value={id}
                  onSelect={() => {
                    close()
                    router.push("/tools/" + id + "/")
                  }}
                >
                  <ToolIcon id={id} />
                  {t.name}
                </CommandItem>
              )
            })}
          </CommandGroup>
        </CommandList>
      </Command>
      <Link className="flyout-browse" href={"/" + c.id + "/"} onClick={close}>
        Browse {c.name}
        <ActionArrow />
      </Link>
    </>
  )
}
export function CategoryMenu({
  c,
  current,
  active,
  setActive,
  onNavigate,
}: {
  c: Collection
  current: boolean
  active: string | null
  setActive: (id: string | null) => void
  onNavigate?: () => void
}) {
  const open = active === c.id
  const input = useRef<HTMLInputElement>(null),
    trigger = useRef<HTMLButtonElement>(null)
  if (!c.ids.length)
    return (
      <Link
        href={"/" + c.id + "/"}
        aria-label={c.name}
        title={c.name}
        onClick={onNavigate}
        aria-current={current ? "page" : undefined}
      >
        <CategoryIcon id={c.id} />
        <span>{c.name}</span>
      </Link>
    )
  const label = (
    <>
      <CategoryIcon id={c.id} />
      <span className="nav-caption">{c.name}</span>
      <small>{c.ids.length}</small>
      <ChevronRight aria-hidden className="nav-chevron" />
    </>
  )
  const close = () => {
    setActive(null)
    onNavigate?.()
  }
  if (onNavigate)
    return (
      <div>
        <Button
          ref={trigger}
          variant="ghost"
          className="nav-category"
          aria-expanded={open}
          aria-label={c.name + " tools"}
          onClick={() => setActive(open ? null : c.id)}
        >
          {label}
        </Button>
        {open && (
          <div
            className="mobile-tool-list"
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault()
                e.stopPropagation()
                setActive(null)
                trigger.current?.focus()
              }
            }}
          >
            <Results c={c} close={close} input={input} />
          </div>
        )}
      </div>
    )
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setActive(c.id)
        } else if (open) setActive(null)
      }}
    >
      <PopoverTrigger
        openOnHover
        delay={110}
        closeDelay={180}
        aria-label={c.name + " tools"}
        className={"nav-category" + (current ? " current-collection" : "")}
      >
        {label}
      </PopoverTrigger>
      <PopoverContent
        className="category-flyout"
        side="right"
        align="start"
        sideOffset={9}
        initialFocus={input}
        aria-label={c.name + " tools"}
      >
        <Results c={c} close={close} input={input} />
      </PopoverContent>
    </Popover>
  )
}
