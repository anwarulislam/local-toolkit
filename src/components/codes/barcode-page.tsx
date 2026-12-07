"use client"
import { useState } from "react"
import { describeTool, type Options } from "@/core"
import { bars } from "@/core/engines/barcode-specs"
import { BenchFrame } from "../bench-frame"
import { Field, FieldLabel } from "../ui/field"
import { Card, CardContent } from "../ui/card"
import { Input } from "../ui/input"
import { Button } from "../ui/button"
import { Checkbox } from "../ui/checkbox"
import { Alert, AlertDescription } from "../ui/alert"
import { Segments } from "../editors/codec-workspace"
import { useTextSource } from "../editors/use-text-source"
import { Amount, ColorPair } from "./controls"
import { useSymbol } from "./use-symbol"
export function BarcodePage({ id }: { id: string }) {
  const spec = describeTool(id),
    [text, setText] = useState(spec.example ?? ""),
    [o, set] = useState<Options>(() =>
      Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
    ),
    mode = String(o.symbology),
    job = useSymbol(id, text, o),
    { cancel, notice } = useTextSource(id, setText),
    change = (k: string, v: string | number | boolean) =>
      set((prev) => ({ ...prev, [k]: v }))
  return (
    <BenchFrame
      id={id}
      status={job.error || (job.m ? mode + " ready" : "Preparing barcode…")}
      commands={["SVG", "PNG"].map((format) => (
        <Button
          key={format}
          size="sm"
          variant={format === "SVG" ? "outline" : "default"}
          disabled={!job.m || job.busy}
          onClick={() => void job.save(format)}
        >
          {format}
        </Button>
      ))}
    >
      <div className="audit-workspace">
        <Card>
          <CardContent className="grid gap-4">
            <Segments
              label="Symbology"
              choices={Object.keys(bars)}
              value={mode}
              change={(v) => {
                change("symbology", v)
                cancel()
                setText(bars[v][1])
              }}
            />
            <Field>
              <FieldLabel htmlFor="barcode-value">Value</FieldLabel>
              <Input
                id="barcode-value"
                value={text}
                onChange={(e) => {
                  cancel()
                  setText(e.target.value)
                }}
              />
              <small>{bars[mode][2]}</small>
            </Field>
          </CardContent>
        </Card>
        <div className="art-stage barcode-stage">
          {job.src && <img alt="Barcode preview" src={job.src} />}
          <span className="sr-only">{job.m?.value}</span>
        </div>
        {(notice || job.error) && (
          <Alert>
            <AlertDescription>{notice || job.error}</AlertDescription>
          </Alert>
        )}
        <Card>
          <CardContent className="barcode-settings">
            <Amount
              label="Bar width"
              unit="px"
              min={1}
              max={6}
              value={Number(o.width)}
              change={(v) => change("width", v)}
            />
            <Amount
              label="Height"
              unit="px"
              min={40}
              max={240}
              value={Number(o.height)}
              change={(v) => change("height", v)}
            />
            <div className="grid gap-2">
              <FieldLabel>
                <Checkbox
                  checked={!!o.text}
                  onCheckedChange={(v) => change("text", v === true)}
                />
                Show text
              </FieldLabel>
              {["fg", "bg"].map((k, i) => (
                <ColorPair
                  key={k}
                  label={i ? "Background" : "Bars"}
                  value={String(o[k])}
                  change={(v) => change(k, v)}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </BenchFrame>
  )
}
