"use client"
import { useRef, type RefObject } from "react"
import { Button } from "./ui/button"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ChevronRight } from "lucide-react"
import { collections, byId } from "@/catalog"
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
    ids = c.ids.filter((id) => live.has(id))
  return (
    <>
      <Command label={c.name + " tools"} loop>
        <CommandInput
          ref={input}
          autoFocus
          aria-label={"Search " + c.name + " tools"}
          placeholder={"Search " + c.name.toLowerCase() + " tools…"}
        />
        <CommandList>
          <CommandEmpty>
            {ids.length
              ? "No matching tools. Try another search."
              : "No tools available in this collection yet."}
          </CommandEmpty>
          <CommandGroup>
            {ids.map((id) => {
              const t = byId.get(id)!
              return (
                <CommandItem
                  key={id}
                  value={t.name + " " + id}
                  keywords={[t.summary]}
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
