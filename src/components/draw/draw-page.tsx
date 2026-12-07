"use client"
import { useEffect, useState, useId } from "react"
import Link from "next/link"
import { BenchFrame } from "../bench-frame"
import { Button } from "../ui/button"
import { Card } from "../ui/card"
import { Input } from "../ui/input"
import { Field, FieldLabel } from "../ui/field"
import { Checkbox } from "../ui/checkbox"
import { Textarea } from "../ui/textarea"
import { CopyButton } from "../copy-button"
import { ChoiceRow } from "../inspector"
import { Alert, AlertDescription } from "../ui/alert"
import {
  drawIds,
  drawTabs,
  nameTypes,
  dieSides,
} from "@/core/engines/draw-specs"
import { describeColor, randomDraw } from "@/core/engines/draw"
import { describeTool, type Options } from "@/core"
import { validate } from "@/core/types"
import { useTextSource } from "../editors/use-text-source"
function Digit({
  label,
  v,
  min,
  max,
  set,
}: {
  label: string
  v: string | number
  min?: number
  max?: number
  set: (s: string) => void
}) {
  const id = useId()
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        type="number"
        step={min === undefined ? "any" : 1}
        min={min}
        max={max}
        id={id}
        value={v}
        onChange={(e) => set(e.target.value)}
      />
    </Field>
  )
}
export function DrawPage({ id }: { id: string }) {
  const i = drawIds.indexOf(id),
    spec = describeTool(id),
    [o, set] = useState<Options>(() =>
      Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
    ),
    [list, L] = useState<string[]>([]),
    [coin, C] = useState(""),
    [error, E] = useState(""),
    [src, S] = useState(spec.example || ""),
    file = useTextSource(id, S, i === 3)
  const patch = (k: string, v: string | number | boolean) =>
      set((s) => ({ ...s, [k]: v })),
    lines = src.split(/\r?\n/).filter((s) => s.trim()).length,
    joined = list.join(i === 0 ? ", " : "\n")
  function draw(action?: string) {
    try {
      const opts = validate(spec.fields, {
          ...o,
          ...(action ? { action } : {}),
        }),
        newList = randomDraw(id, opts, src)
      if (action === "Flip a coin") C(newList[0])
      else L(newList)
      E("")
    } catch (e) {
      E(e instanceof Error ? e.message : "Could not generate a result.")
    }
  }
  useEffect(() => {
    if (i < 3) {
      const opts = Object.fromEntries(
        spec.fields.map((f) => [f.key, f.initial]),
      )
      L(randomDraw(id, opts))
    }
  }, [i, id, spec])
  const field = (k: string, max?: number) => {
      const f = spec.fields.find((v) => v.key === k)!
      return (
        <Digit
          label={f.label}
          v={String(o[k])}
          min={f.type === "number" ? f.min : undefined}
          max={max ?? (f.type === "number" ? f.max : undefined)}
          set={(s) => patch(k, f.type === "number" && s !== "" ? Number(s) : s)}
        />
      )
    },
    go = (
      <Button size="sm" onClick={() => draw()}>
        Generate
      </Button>
    ),
    copy = (
      <CopyButton
        label={i === 1 || i === 2 ? "Copy all" : "Copy"}
        text={joined}
      />
    ),
    total = list.reduce((a, v) => a + (Number(v) || 0), 0),
    status =
      i === 0
        ? list.length +
          " number" +
          (list.length === 1 ? "" : "s") +
          " · crypto.getRandomValues"
        : i === 1
          ? list.length + " random colors"
          : i === 2
            ? list.length + " made-up names"
            : i === 3
              ? lines + " entries"
              : list.length
                ? "Total " + total
                : "Roll the dice or flip a coin"
  return (
    <BenchFrame
      id={id}
      status={status}
      commands={
        <nav aria-label="Random generators" className="draw-tabs">
          {drawIds.map((x, j) => (
            <Link
              aria-current={id === x ? "page" : undefined}
              key={x}
              href={"/tools/" + x + "/"}
            >
              {drawTabs[j]}
            </Link>
          ))}
        </nav>
      }
    >
      <div className="draw-workspace">
        {(error || file.notice) && (
          <Alert>
            <AlertDescription>{error || file.notice}</AlertDescription>
          </Alert>
        )}
        {i === 0 ? (
          <>
            <Card className="draw-options">
              <div className="draw-numbers">
                {field("min")}
                {field("max")}
                {field("count")}
                {field("decimals")}
                {["distinct", "sort"].map((k, j) => (
                  <Field key={k} orientation="horizontal">
                    <Checkbox
                      id={"draw-" + k}
                      checked={!!o[k]}
                      onCheckedChange={(v) => patch(k, v === true)}
                    />
                    <FieldLabel htmlFor={"draw-" + k}>
                      {j ? "Sort" : "No duplicates"}
                    </FieldLabel>
                  </Field>
                ))}
              </div>
            </Card>
            <Card className="draw-result">
              <output className={list.length === 1 ? "draw-large" : ""}>
                {joined}
              </output>
              <div>
                {go}
                {copy}
              </div>
            </Card>
          </>
        ) : i === 1 || i === 2 ? (
          <>
            {i === 2 && (
              <ChoiceRow
                label="Name format"
                values={nameTypes}
                value={String(o.type)}
                set={(v) => patch("type", v)}
              />
            )}
            <div className="draw-controls">
              {field("count")}
              {go}
              {copy}
            </div>
            <div className={i === 1 ? "draw-colors" : "draw-names"}>
              {list.map((v, j) => {
                if (i === 2) return <span key={j}>{v}</span>
                const color = describeColor(v)
                return (
                  <Card key={j} className="draw-swatch">
                    <i style={{ background: v }} />
                    <div>
                      <strong>{v}</strong>
                      <CopyButton label={"Copy " + v} text={v} />
                      <small>{color.rgb}</small>
                      <small>{color.hsl}</small>
                    </div>
                  </Card>
                )
              })}
            </div>
          </>
        ) : i === 3 ? (
          <div className="draw-pair">
            <Card
              className="draw-options"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                e.stopPropagation()
                void file.load(e.dataTransfer.files[0])
              }}
            >
              <Field>
                <FieldLabel htmlFor="draw-entries">
                  Entries (one per line)
                </FieldLabel>
                <Textarea
                  id="draw-entries"
                  value={src}
                  onChange={(e) => {
                    file.cancel()
                    S(e.target.value)
                  }}
                />
              </Field>
              <div className="draw-controls">
                {field("count", Math.max(1, lines))}
                <Button onClick={() => draw("Pick")}>Pick</Button>
                <Button variant="outline" onClick={() => draw("Shuffle all")}>
                  Shuffle all
                </Button>
              </div>
            </Card>
            <Card className="draw-result">
              <span>Result</span>
              {list.length ? (
                <>
                  <output className={list.length === 1 ? "draw-large" : ""}>
                    {joined}
                  </output>
                  {copy}
                </>
              ) : (
                <p>Press Pick or Shuffle.</p>
              )}
            </Card>
          </div>
        ) : (
          <div className="draw-pair">
            <Card className="draw-options">
              <div className="draw-controls">
                {field("count")}
                <ChoiceRow
                  label="Sides"
                  values={dieSides}
                  value={String(o.sides)}
                  set={(v) => patch("sides", v)}
                />
              </div>
              <Button onClick={() => draw("Roll")}>
                Roll {String(o.count) + String(o.sides)}
              </Button>
              {list.length > 0 && (
                <>
                  <div className="draw-dice">
                    {list.map((v, j) => (
                      <span key={j}>{v}</span>
                    ))}
                  </div>
                  <strong>Total {total}</strong>
                </>
              )}
            </Card>
            <Card className="draw-options">
              <span>Coin flip</span>
              <Button variant="outline" onClick={() => draw("Flip a coin")}>
                Flip a coin
              </Button>
              {coin && <output className="draw-large">{coin}</output>}
            </Card>
          </div>
        )}
      </div>
    </BenchFrame>
  )
}
