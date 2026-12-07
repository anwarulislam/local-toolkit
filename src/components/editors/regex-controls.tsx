"use client"
import { Field, FieldLabel } from "../ui/field"
import { Checkbox } from "../ui/checkbox"
export { useEditorModel as useRegex } from "./use-editor-model"
export function RegexCheck({
  label,
  checked,
  change,
}: {
  label: string
  checked: boolean
  change: (v: boolean) => void
}) {
  return (
    <Field orientation="horizontal" className="w-auto">
      <FieldLabel>
        <Checkbox checked={checked} onCheckedChange={(v) => change(!!v)} />
        {label}
      </FieldLabel>
    </Field>
  )
}
