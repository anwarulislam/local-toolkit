"use client"
import { useState } from "react"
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
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverTitle,
} from "./ui/popover"
import { ActionArrow } from "./action-arrow"
const live = new Set(liveIds)
type Collection = (typeof collections)[number]
function Results({ c, close }: { c: Collection; close: () => void }) {
  const router = useRouter(),
    ids = c.ids.filter((id) => live.has(id))
  return (
    <>
      <Command label={c.name + " tools"}>
        <CommandInput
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
  const [hover, setHover] = useState(false)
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
        <button
          className="nav-category"
          aria-expanded={open}
          aria-label={c.name + " tools"}
          onClick={() => setActive(open ? null : c.id)}
        >
          {label}
        </button>
        {open && (
          <div className="mobile-tool-list">
            <Results c={c} close={close} />
          </div>
        )}
      </div>
    )
  return (
    <Popover
      open={open}
      onOpenChange={(next, details) => {
        if (next) {
          setHover(details.reason === "trigger-hover")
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
        initialFocus={
          hover ? false : (type) => (type === "keyboard" ? true : false)
        }
      >
        <PopoverTitle className="flyout-heading">
          <CategoryIcon id={c.id} />
          {c.name}
        </PopoverTitle>
        <Results c={c} close={close} />
      </PopoverContent>
    </Popover>
  )
}
