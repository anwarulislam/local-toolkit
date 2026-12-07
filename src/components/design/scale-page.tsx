"use client"
import { useState } from "react"
import { useMeasure } from "./use-measure"
import { typeRows, tokens } from "@/core/engines/measure"
import { BenchFrame } from "../bench-frame"
import { Inspector, ChoiceRow } from "../inspector"
import { Card } from "../ui/card"
import { Field, FieldLabel } from "../ui/field"
import { Input } from "../ui/input"
import { CopyButton } from "../copy-button"
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
  TableCell,
} from "../ui/table"
export function ScalePage({ id }: { id: string }) {
  const m = useMeasure(id),
    { o, field, change, r } = m,
    [open, P] = useState(true),
    type = id === "type-scale",
    rws = r.error ? [] : type ? typeRows(o) : [],
    rows = r.error || type ? [] : tokens(o),
    family = String(
      o.custom ||
        {
          "System sans": "system-ui",
          "System serif": "ui-serif, Georgia, serif",
          "System mono": "ui-monospace, monospace",
          Rounded: "ui-rounded, system-ui",
        }[String(o.font)] ||
        "system-ui",
    )
  const css = (
    <Card className="design-code">
      <pre aria-label="CSS output">{r.error || r.value}</pre>
    </Card>
  )
  return (
    <BenchFrame
      id={id}
      status={r.error || r.status}
      commands={type && <CopyButton label="Copy CSS" text={r.value} />}
      inspector={
        type && (
          <Inspector
            visual
            name="Type Scale"
            spec={m.spec}
            options={o}
            change={change}
            open={open}
            setOpen={P}
            wrapControls={() => (
              <>
                <section className="side-section">
                  <h3>Scale</h3>
                  {["base", "ratio", "steps", "fluid"].map(field)}
                </section>
                <section className="side-section">
                  <h3>Preview</h3>
                  {["font", "custom", "sample"].map(field)}
                  <small>Use a font already installed on this device.</small>
                </section>
              </>
            )}
          />
        )
      }
    >
      {type ? (
        <div className="audio-workspace analysis-workspace">
          {rws
            .slice()
            .reverse()
            .map((v) => (
              <div key={v.label} className="type-specimen">
                <small>
                  <strong>{v.label}</strong>
                  <br />
                  {v.px.toFixed(2)}px
                  <br />
                  {v.rem.toFixed(3)}rem
                </small>
                <p
                  style={{
                    fontFamily: family,
                    fontSize: v.px,
                    lineHeight: v.leading,
                  }}
                >
                  {o.sample}
                </p>
              </div>
            ))}
          {css}
        </div>
      ) : (
        <div className="worksheet-layout">
          <Card className="audio-card">
            {field("root")}
            {field("px")}
            <Field>
              <FieldLabel htmlFor="space-rem">Rem</FieldLabel>
              <Input
                type="number"
                id="space-rem"
                step="any"
                value={+(Number(o.px) / Number(o.root)).toFixed(5) || 0}
                onChange={(e) => change("px", +e.target.value * Number(o.root))}
              />
            </Field>
            <ChoiceRow
              label="Scale"
              values={["Linear", "Geometric", "Tailwind"]}
              value={String(o.scale)}
              set={(v) => change("scale", v)}
            />
            {o.scale !== "Tailwind" && (
              <>
                {field("base")}
                {field("steps")}
                {o.scale === "Geometric" && field("ratio")}
              </>
            )}
            {field("prefix")}
            <CopyButton label="Copy CSS" text={r.value} />
          </Card>
          <div className="worksheet-results">
            <Card className="audio-card">
              <strong>Spacing scale</strong>
              <Table>
                <TableHeader>
                  <TableRow>
                    {["Token", "px", "rem", "Preview"].map((v) => (
                      <TableHead key={v}>{v}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((v) => (
                    <TableRow key={v.name}>
                      <TableCell>{v.name}</TableCell>
                      <TableCell>{v.px}</TableCell>
                      <TableCell>{v.rem}</TableCell>
                      <TableCell>
                        <span className="space-token" style={{ width: v.px }} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
            {css}
          </div>
        </div>
      )}
    </BenchFrame>
  )
}
