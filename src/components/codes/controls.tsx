"use client"
import { useId, useState, useEffect } from "react"
import { Field, FieldLabel } from "../ui/field"
import { Input } from "../ui/input"
import { Slider } from "../ui/slider"
export function Amount({
  label,
  value,
  min,
  max,
  unit,
  change,
  display,
  step = 1,
}: {
  label: string
  value: number
  min: number
  max: number
  unit?: string
  change: (n: number) => void
  step?: number
  display?: string
}) {
  const id = useId(),
    [draft, set] = useState(String(value))
  useEffect(() => set(String(value)), [value])
  return (
    <Field>
      <div className="art-value">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <Input
          id={id}
          type="number"
          step={step}
          min={min}
          max={max}
          value={draft}
          onChange={(e) => {
            const v = e.target.value,
              n = Number(v)
            set(v)
            if (
              v &&
              Math.abs((n - min) / step - Math.round((n - min) / step)) <
                1e-7 &&
              n >= min &&
              n <= max
            )
              change(n)
          }}
          onBlur={() => set(String(value))}
        />
        {unit}
      </div>
      <Slider
        thumbLabel={label + " slider"}
        min={min}
        max={max}
        step={step}
        value={[value]}
        onValueChange={(v) => change(Array.isArray(v) ? v[0] : v)}
      />
      {display && <small>{display}</small>}
    </Field>
  )
}
export function ColorPair({
  label,
  value,
  change,
}: {
  label: string
  value: string
  change: (s: string) => void
}) {
  return (
    <div className="art-color">
      <Input
        type="color"
        aria-label={label}
        value={/^#[a-f\d]{6}$/i.test(value) ? value : "#000000"}
        onChange={(e) => change(e.target.value)}
      />
      <Input
        aria-label={label + " hex value"}
        value={value}
        onChange={(e) => change(e.target.value)}
      />
    </div>
  )
}
