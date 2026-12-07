"use client"
import { useId } from "react"
import { Input } from "../ui/input"
import { Textarea } from "../ui/textarea"
import { Field, FieldLabel } from "../ui/field"
import { Checkbox } from "../ui/checkbox"
import { MenuSelect } from "../menu-select"
import { Amount } from "../codes/controls"
import type { Field as Definition, Option } from "@/core/types"
import { Card } from "../ui/card"
import { CopyButton } from "../copy-button"
export function ToolInput({
  label,
  value,
  change,
  multi = false,
  placeholder,
}: {
  label: string
  value: string
  change: (v: string) => void
  multi?: boolean
  placeholder?: string
}) {
  const id = useId(),
    props = {
      id,
      value,
      placeholder,
      onChange: (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) => change(e.target.value),
    }
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {multi ? <Textarea {...props} /> : <Input {...props} />}
    </Field>
  )
}
export function ToolControl({
  f,
  v,
  change,
  multi = false,
}: {
  f: Definition
  v: Option
  change: (v: Option) => void
  multi?: boolean
}) {
  const id = useId()
  if (f.type === "number")
    return (
      <Amount
        label={f.label}
        min={f.min}
        max={f.max}
        step={f.step}
        value={Number(v)}
        change={change}
      />
    )
  if (f.type === "boolean")
    return (
      <Field className="w-auto" orientation="horizontal">
        <Checkbox
          id={id}
          aria-label={f.label}
          checked={!!v}
          onCheckedChange={(n) => change(!!n)}
        />
        <FieldLabel htmlFor={id}>{f.label}</FieldLabel>
      </Field>
    )
  if (f.type === "select")
    return (
      <Field>
        <FieldLabel htmlFor={id}>{f.label}</FieldLabel>
        <MenuSelect
          id={id}
          label={f.label}
          options={f.choices}
          value={String(v)}
          change={change}
        />
      </Field>
    )
  return (
    <ToolInput
      label={f.label}
      value={String(v)}
      change={change}
      multi={multi}
    />
  )
}
export function TextResult({ title, text }: { title: string; text: string }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <h2>{title}</h2>
        <CopyButton text={text} label={"Copy " + title} />
      </div>
      <pre className="whitespace-pre-wrap break-all font-mono">{text}</pre>
    </Card>
  )
}
