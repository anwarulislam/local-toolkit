"use client"
import { useState, useId, useMemo } from "react"
import { BenchFrame } from "../bench-frame"
import { MenuSelect } from "../menu-select"
import { CopyButton } from "../copy-button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardAction,
} from "../ui/card"
import { Field, FieldLabel, FieldGroup } from "../ui/field"
import { Input } from "../ui/input"
import { Textarea } from "../ui/textarea"
import { Slider } from "../ui/slider"
import { Alert, AlertDescription } from "../ui/alert"
import { worksheets } from "@/core/engines/worksheet-specs"
import { calculateSheet } from "@/core/engines/worksheet"
export function WorksheetPage({ id }: { id: string }) {
  const sheet = worksheets[id],
    uid = useId(),
    [values, set] = useState(() =>
      Object.fromEntries(sheet.inputs.map((f) => [f.key, f.initial])),
    )
  const { rows, error } = useMemo(() => {
    try {
      return { rows: calculateSheet(id, values), error: "" }
    } catch (e) {
      return { rows: [], error: e instanceof Error ? e.message : String(e) }
    }
  }, [id, values])
  const change = (key: string, value: string) =>
    set((v) => ({ ...v, [key]: value }))
  return (
    <BenchFrame
      id={id}
      status={error || (rows[0] ? rows[0][0] + ": " + rows[0][1] : "Ready")}
    >
      <div className="worksheet-layout">
        <Card>
          <CardContent>
            <FieldGroup>
              {sheet.inputs.map((f) => (
                <Field key={f.key}>
                  <FieldLabel htmlFor={uid + f.key}>{f.label}</FieldLabel>
                  {f.kind === "select" ? (
                    <MenuSelect
                      label={f.label}
                      id={uid + f.key}
                      options={f.choices!}
                      value={values[f.key]}
                      change={(v) => change(f.key, v)}
                    />
                  ) : f.kind === "list" ? (
                    <Textarea
                      id={uid + f.key}
                      value={values[f.key]}
                      onChange={(e) => change(f.key, e.target.value)}
                    />
                  ) : (
                    <div className="worksheet-input">
                      <Input
                        id={uid + f.key}
                        type={f.kind === "duration" ? "text" : "number"}
                        step="any"
                        placeholder={f.initial === "" ? "?" : undefined}
                        value={values[f.key]}
                        onChange={(e) => change(f.key, e.target.value)}
                      />
                      {f.unit && <span aria-hidden>{f.unit}</span>}
                    </div>
                  )}
                  {f.range && (
                    <Slider
                      thumbLabel={f.label + " slider"}
                      min={f.range[0]}
                      max={f.range[1]}
                      step={f.range[2]}
                      value={[
                        Math.max(
                          f.range[0],
                          Math.min(f.range[1], Number(values[f.key]) || 0),
                        ),
                      ]}
                      onValueChange={(v) =>
                        change(f.key, String(Array.isArray(v) ? v[0] : v))
                      }
                    />
                  )}
                </Field>
              ))}
            </FieldGroup>
            {sheet.note && <p className="worksheet-note">{sheet.note}</p>}
          </CardContent>
        </Card>
        <div className="worksheet-results">
          {error ? (
            <Alert>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : (
            rows.map(([label, value, detail], i) => (
              <Card key={label} className={!i ? "worksheet-primary" : ""}>
                <CardHeader>
                  <CardDescription>{label}</CardDescription>
                  <CardTitle>{value}</CardTitle>
                  {detail && <small>{detail}</small>}
                  <CardAction>
                    <CopyButton label={"Copy " + label} text={value} />
                  </CardAction>
                </CardHeader>
              </Card>
            ))
          )}
        </div>
      </div>
    </BenchFrame>
  )
}
