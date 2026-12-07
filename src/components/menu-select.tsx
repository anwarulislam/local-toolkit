"use client"
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectGroup,
  SelectValue,
} from "./ui/select"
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
  options: readonly (string | { value: string; label: string })[]
  change: (v: string) => void
}) {
  const items = options.map((o) =>
    typeof o === "string" ? { value: o, label: o } : o,
  )
  return (
    <Select
      disabled={disabled}
      items={items}
      value={value}
      onValueChange={(v) => {
        if (v !== null) change(v)
      }}
    >
      <SelectTrigger className="w-full" id={id} aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {items.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
