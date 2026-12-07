"use client"
import { useId } from "react"
import { Input } from "../ui/input"
import { Textarea } from "../ui/textarea"
import {
  Field,
  FieldLabel,
  FieldSet,
  FieldLegend,
  FieldGroup,
} from "../ui/field"
import { Slider } from "../ui/slider"
import { MenuSelect } from "../menu-select"
import { ChoiceRow } from "../inspector"
import { documents, currencies } from "@/core/engines/business-specs"
import type { BusinessDoc, DocKey } from "@/core/engines/business-model"
export function DocumentSettings({
  id,
  doc: d,
  change,
}: {
  id: string
  doc: BusinessDoc
  change: (k: DocKey, v: string) => void
}) {
  const uid = useId(),
    t = documents[id],
    packing = id === "packing-slip",
    expense = id === "expense-report"
  function field(key: DocKey, label: string, type = "text", slider = false) {
    const attrs = {
      id: uid + key,
      value: d[key],
      onChange: (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) => change(key, e.target.value),
    }
    return (
      <Field>
        <FieldLabel htmlFor={uid + key}>{label}</FieldLabel>
        {type === "area" ? (
          <Textarea {...attrs} />
        ) : (
          <Input
            type={type}
            step={type === "number" ? "any" : undefined}
            {...attrs}
          />
        )}
        {slider && (
          <Slider
            thumbLabel={label + " slider"}
            min={0}
            max={100}
            step={0.1}
            value={[Math.min(100, Math.max(0, Number(d[key]) || 0))]}
            onValueChange={(v) =>
              change(key, String(Array.isArray(v) ? v[0] : v))
            }
          />
        )}
      </Field>
    )
  }
  const party = (title: string, from: boolean) => (
    <FieldSet>
      <FieldLegend>{title}</FieldLegend>
      {field(from ? "fromName" : "toName", "Name")}
      {field(from ? "fromAddress" : "toAddress", "Address & contact", "area")}
    </FieldSet>
  )
  return (
    <FieldGroup className="doc-settings">
      <FieldSet>
        <FieldLegend>Document</FieldLegend>
        {field("number", t.number)}
        <div className="doc-dates">
          {field("date", "Date", "date")}
          {t.due && field("due", t.due, "date")}
        </div>
        {!packing && (
          <Field>
            <FieldLabel htmlFor={uid + "currency"}>Currency</FieldLabel>
            <MenuSelect
              id={uid + "currency"}
              label="Currency"
              value={d.currency}
              options={currencies}
              change={(v) => change("currency", v)}
            />
          </Field>
        )}
        {id === "receipt-generator" && field("method", "Payment method")}
        <ChoiceRow
          label="Paper"
          values={["Letter", "A4"]}
          value={d.paper}
          set={(v) => change("paper", v)}
        />
      </FieldSet>
      {party(t.from, true)}
      {party(t.to, false)}
      {!packing && !expense && (
        <FieldSet>
          <FieldLegend>Tax &amp; discount</FieldLegend>
          {field("taxLabel", "Tax label")}
          {field("taxRate", "Tax rate %", "number", true)}
          {field(
            "discount",
            d.discountType === "%" ? "Discount %" : "Discount",
            "number",
            d.discountType === "%",
          )}
          <ChoiceRow
            label="Discount type"
            values={["%", "Amount"]}
            value={d.discountType}
            set={(v) => change("discountType", v)}
          />
          {field("shipping", "Shipping", "number")}
        </FieldSet>
      )}
      <FieldSet>
        <FieldLegend>Notes</FieldLegend>
        {field("notes", "Notes", "area")}
        {!packing && field("terms", "Terms / payment details", "area")}
      </FieldSet>
    </FieldGroup>
  )
}
