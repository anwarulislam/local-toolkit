"use client"
import { describeTool, type Options } from "@/core"
import { ToolControl } from "../editors/tool-form"
import { Segments } from "../editors/codec-workspace"
import { Card } from "../ui/card"
import { Amount } from "../codes/controls"
export function EstimateForm({
  id,
  o,
  change,
}: {
  id: string
  o: Options
  change: (v: Options) => void
}) {
  return (
    <Card className="audio-card">
      {describeTool(id).fields.map((f) => {
        const set = (v: string | number | boolean) => {
          const n = { ...o, [f.key]: v }
          if (f.key === "units") {
            const metric = v === "kg / cm"
            n.weight = +(
              Number(o.weight) * (metric ? 0.45359237 : 1 / 0.45359237)
            ).toFixed(2)
            n.height = +(Number(o.height) * (metric ? 2.54 : 1 / 2.54)).toFixed(
              2,
            )
          }
          change(n)
        }
        if (f.type === "select" && ["frequency", "unit"].includes(f.key))
          return (
            <Segments
              key={f.key}
              label={f.label}
              caption
              choices={[...f.choices]}
              value={String(o[f.key])}
              change={set}
            />
          )
        if (f.type === "number")
          return (
            <Amount
              key={f.key}
              label={f.label}
              unit={
                f.key === "rate"
                  ? "%"
                  : f.key === "age"
                    ? "years"
                    : f.key === "weight"
                      ? o.units === "lb / in"
                        ? "lb"
                        : "kg"
                      : f.key === "height"
                        ? o.units === "lb / in"
                          ? "in"
                          : "cm"
                        : ""
              }
              min={f.min}
              max={f.max}
              step={f.step}
              value={Number(o[f.key])}
              change={set}
            />
          )
        return <ToolControl key={f.key} f={f} v={o[f.key]} change={set} />
      })}
    </Card>
  )
}
