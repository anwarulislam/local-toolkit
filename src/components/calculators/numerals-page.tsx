"use client"
import { useState } from "react"
import Link from "next/link"
import {
  baseName,
  currencies,
  numeralIds,
} from "@/core/engines/number-lab-specs"
import { numeralRows } from "@/core/engines/numerals"
import { BenchFrame } from "../bench-frame"
import { useTextSource } from "../editors/use-text-source"
import { Card } from "../ui/card"
import { Input } from "../ui/input"
import { Field, FieldLabel } from "../ui/field"
import { Checkbox } from "../ui/checkbox"
import { MenuSelect } from "../menu-select"
import { ChoiceRow } from "../inspector"
import { CopyButton } from "../copy-button"
import { Alert, AlertDescription } from "../ui/alert"
const tabLabels = ["Number bases", "Roman numerals", "Number to words"]
export function NumeralsPage({ id }: { id: string }) {
  const i = numeralIds.indexOf(id),
    [s, S] = useState(i === 0 ? "255" : i === 1 ? "2024" : "1234.56"),
    [base, B] = useState("10"),
    [target, T] = useState("5"),
    [mode, M] = useState(i === 3 ? "Cheque / invoice" : "Words"),
    [currency, C] = useState("USD"),
    [british, H] = useState(false),
    source = useTextSource(id, S)
  let rows: ReturnType<typeof numeralRows> = [],
    error = ""
  try {
    if (i === 0 && (!Number.isInteger(+target) || +target < 2 || +target > 36))
      throw new Error("Choose a custom base from 2 to 36.")
    rows = numeralRows(id, s, {
      base: +base,
      target: +target,
      mode,
      currency,
      british,
    })
  } catch (e) {
    error = e instanceof Error ? e.message : "Invalid input."
  }
  return (
    <BenchFrame
      id={id}
      status={
        source.notice ||
        (i === 0 && rows[2]
          ? rows[2][1].length + "-digit decimal"
          : "Processed on this device")
      }
    >
      <div className="numeral-workspace">
        <nav className="draw-tabs" aria-label="Number converters">
          {tabLabels.map((v, k) => (
            <Link
              key={v}
              href={"/tools/" + numeralIds[k] + "/"}
              aria-current={k === Math.min(i, 2) ? "page" : undefined}
            >
              {v}
            </Link>
          ))}
        </nav>
        <div className="numeral-input">
          <Field>
            <FieldLabel htmlFor="num-src">
              {i === 1 ? "Number (1–3999) or Roman numeral" : "Number"}
            </FieldLabel>
            <Input
              id="num-src"
              value={s}
              onChange={(e) => {
                source.cancel()
                S(e.target.value)
              }}
            />
          </Field>
          {i === 0 && (
            <Field>
              <FieldLabel htmlFor="num-base">From base</FieldLabel>
              <MenuSelect
                id="num-base"
                label="From base"
                value={base}
                options={Array.from({ length: 35 }, (_, i) => ({
                  value: String(i + 2),
                  label: baseName(i + 2),
                }))}
                change={B}
              />
            </Field>
          )}
        </div>
        {i >= 2 && (
          <div className="draw-controls">
            <ChoiceRow
              label="Output"
              values={["Words", "Cheque / invoice"]}
              value={mode}
              set={M}
            />
            {mode === "Cheque / invoice" && (
              <MenuSelect
                label="Currency"
                value={currency}
                options={currencies}
                change={C}
              />
            )}
            <Field orientation="horizontal">
              <Checkbox
                id="brit"
                checked={british}
                onCheckedChange={(v) => H(v === true)}
              />
              <FieldLabel htmlFor="brit">British “and”</FieldLabel>
            </Field>
          </div>
        )}
        <Card className="numeral-list">
          {i === 0 && error && (
            <Field>
              <FieldLabel htmlFor="num-target-error">Custom base</FieldLabel>
              <Input
                type="number"
                min={2}
                max={36}
                id="num-target-error"
                value={target}
                onChange={(e) => T(e.target.value)}
              />
            </Field>
          )}
          {error ? (
            <Alert>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : (
            rows.map(([k, value]) =>
              k === "Two’s complement" ? (
                <small key={k}>{value}</small>
              ) : (
                <div key={k}>
                  {k === "Custom base" ? (
                    <Input
                      type="number"
                      aria-label={k}
                      min={2}
                      max={36}
                      value={target}
                      onChange={(e) => T(e.target.value)}
                    />
                  ) : (
                    <span>{k}</span>
                  )}
                  <output>{value}</output>
                  <CopyButton label={"Copy " + k} text={value} />
                </div>
              ),
            )
          )}
        </Card>
      </div>
    </BenchFrame>
  )
}
