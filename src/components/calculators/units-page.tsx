"use client"
import { useEditorModel } from "../editors/use-editor-model"
import { BenchFrame } from "../bench-frame"
import { ToolInput } from "../editors/tool-form"
import { Field, FieldLabel } from "../ui/field"
import { MenuSelect } from "../menu-select"
import { Button } from "../ui/button"
import { Card } from "../ui/card"
import { unitData } from "@/core/engines/unit-data"
export function UnitsPage({ id }: { id: string }) {
  const { o, set, source, change, job, status } = useEditorModel(id),
    r = job.result,
    rows = unitData[String(o.category)],
    equiv: [string, number][] = JSON.parse(
      String(r?.metrics?.equivalents || "[]"),
    )
  return (
    <BenchFrame id={id} status={status}>
      <div className="grid content-start gap-4 p-4">
        <Field className="max-w-xs">
          <FieldLabel htmlFor="unit-category">Category</FieldLabel>
          <MenuSelect
            id="unit-category"
            label="Category"
            options={Object.keys(unitData)}
            value={String(o.category)}
            change={(v) =>
              set((p) => ({
                ...p,
                category: v,
                from: unitData[v][0][0],
                to: unitData[v][1][0],
              }))
            }
          />
        </Field>
        <Card className="p-4">
          <div className="grid items-end gap-3 md:grid-cols-3">
            {["from", "to"].map((k, i) => (
              <Field key={k}>
                <FieldLabel htmlFor={"unit-" + k}>
                  {i ? "To" : "From"}
                </FieldLabel>
                <MenuSelect
                  id={"unit-" + k}
                  label={i ? "To" : "From"}
                  value={String(o[k])}
                  options={rows.map(([value, label]) => ({ value, label }))}
                  change={(v) => set((p) => ({ ...p, [k]: v }))}
                />
              </Field>
            ))}
            <Button
              variant="outline"
              onClick={() => {
                if (r) change(String(r.value))
                set((p) => ({ ...p, from: p.to, to: p.from }))
              }}
            >
              Swap
            </Button>
          </div>
          <ToolInput label="Value" value={source} change={change} />
          <strong className="font-mono text-2xl">
            {r
              ? Number(r.value).toLocaleString("en-US", {
                  maximumSignificantDigits: 10,
                })
              : "–"}{" "}
            {String(o.to)}
          </strong>
        </Card>
        <h2>All equivalents</h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {equiv.map(([name, value]) => (
            <Card className="p-3" key={name}>
              <span>{name}</span>
              <code>
                {value.toLocaleString("en-US", {
                  maximumSignificantDigits: 10,
                })}
              </code>
            </Card>
          ))}
        </div>
      </div>
    </BenchFrame>
  )
}
