"use client"
import { useMemo, useId } from "react"
import { MenuSelect } from "../menu-select"
import { Field, FieldLabel } from "../ui/field"
import { Input } from "../ui/input"
import { displayZones } from "@/core/engines/time-zone"
export function ZoneSelect({
  label,
  value,
  change,
}: {
  label: string
  value: string
  change: (v: string) => void
}) {
  const id = useId(),
    zones = useMemo(displayZones, [])
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <MenuSelect
        id={id}
        label={label}
        options={zones}
        value={value || "UTC"}
        change={change}
      />
    </Field>
  )
}
export function WallInput({
  s,
  change,
  seconds = false,
}: {
  s: string
  change: (v: string) => void
  seconds?: boolean
}) {
  const id = useId()
  return (
    <Field>
      <FieldLabel htmlFor={id}>Date &amp; time</FieldLabel>
      <Input
        id={id}
        type="datetime-local"
        step={seconds ? 1 : 60}
        value={s}
        onChange={(e) => change(e.target.value)}
      />
    </Field>
  )
}
