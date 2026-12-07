"use client"
import { useId, useMemo, useState } from "react"
import { BenchFrame } from "../bench-frame"
import { Button } from "../ui/button"
import { Card } from "../ui/card"
import { Field, FieldLabel } from "../ui/field"
import { Input } from "../ui/input"
import { Alert, AlertDescription } from "../ui/alert"
import { ChoiceRow } from "../inspector"
import { Amount, ColorPair } from "../codes/controls"
import { PdfInput } from "./pdf-input"
import { downloadResult, useDocument } from "./use-document"
import {
  positions,
  numberStyles,
  waterStyles,
} from "@/core/engines/pdf-stamp-specs"
import { localDate, stampText, stampPages } from "@/core/engines/pdf-stamp-text"
import { describeTool, runTool, type Options } from "@/core"
import { StampPreview } from "./stamp-preview"
function TextBox({
  label,
  value,
  change,
  type = "text",
  hint,
  placeholder,
  min,
  max,
}: {
  label: string
  value: string
  change: (s: string) => void
  type?: string
  hint?: string
  placeholder?: string
  min?: number
  max?: number
}) {
  const id = useId()
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        type={type}
        min={min}
        max={max}
        value={value}
        placeholder={placeholder}
        onChange={(e) => change(e.target.value)}
      />
      {hint && <small>{hint}</small>}
    </Field>
  )
}
export function StampPage({ id }: { id: string }) {
  const state = useDocument(id),
    { file, doc } = state,
    spec = describeTool(id),
    water = id === "pdf-watermark",
    num = id === "pdf-page-numbers",
    header = !water && !num,
    kind = water ? "water" : num ? "number" : "header",
    [now] = useState(() => new Date()),
    defaults = useMemo(
      () =>
        Object.fromEntries(
          spec.fields.map((f) => [
            f.key,
            f.key === "date" ? localDate(now) : f.initial,
          ]),
        ),
      [spec, now],
    ),
    [o, set] = useState<Options>(defaults),
    setOpt = (k: string, v: string | number) =>
      set((prev) => ({ ...prev, [k]: v })),
    [busy, setBusy] = useState(false),
    [issue, setIssue] = useState(""),
    count = doc?.numPages || 0,
    filename = file?.name || "document.pdf"
  let selected: number[] = [],
    labels: string[] = [],
    error = ""
  if (doc)
    try {
      selected = stampPages(String(o.pages), count)
      if (!selected.length) throw new Error("No pages match this selection.")
      const preview = (s: string) =>
        stampText(s, o, 0, selected.length, filename, now)
      labels = water
        ? [String(o.text)]
        : num
          ? [preview(String(o.format))]
          : positions.map((_, i) => preview(String(o["slot" + i])))
    } catch (e) {
      error = e instanceof Error ? e.message : "Invalid options."
    }
  const text = (
      k: string,
      hint?: string,
      type = "text",
      placeholder?: string,
    ) => {
      const f = spec.fields.find((f) => f.key === k)!
      return (
        <TextBox
          key={k}
          label={f.label}
          value={String(o[k])}
          change={(s) =>
            setOpt(k, f.type === "number" && s !== "" ? Number(s) : s)
          }
          type={type}
          hint={hint}
          placeholder={placeholder}
          min={f.type === "number" ? f.min : undefined}
          max={f.type === "number" ? f.max : undefined}
        />
      )
    },
    amount = (k: string, unit: string) => {
      const f = spec.fields.find((f) => f.key === k)!
      return f.type === "number" ? (
        <Amount
          label={f.label}
          value={Number(o[k])}
          min={f.min}
          max={f.max}
          step={f.step}
          unit={unit}
          change={(n) => setOpt(k, n)}
        />
      ) : null
    },
    color = (
      <div>
        {!header && <span>Color</span>}
        <ColorPair
          label={water ? "Watermark color" : num ? "Number color" : "Color"}
          value={String(o.color)}
          change={(s) => setOpt("color", s)}
        />
      </div>
    ),
    samples = (v: string[], key: string) => (
      <div className="stamp-presets">
        {v.map((s) => (
          <Button
            key={s}
            size="sm"
            variant={s === o[key] ? "secondary" : "outline"}
            aria-pressed={s === o[key]}
            onClick={() => setOpt(key, s)}
          >
            {s}
          </Button>
        ))}
      </div>
    )
  async function save() {
    if (!file || busy) return
    setBusy(true)
    setIssue("")
    try {
      const r = await runTool(id, file, o)
      downloadResult(r.value, r.mime, r.filename)
    } catch (e) {
      setIssue(e instanceof Error ? e.message : "Could not save the PDF.")
    } finally {
      setBusy(false)
    }
  }
  return (
    <BenchFrame
      id={id}
      status={count ? count + " pages" : "Open a PDF"}
      commands={
        file && (
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                state.close()
                set(defaults)
                setIssue("")
              }}
            >
              Close
            </Button>
            {doc && (
              <Button size="sm" disabled={!!error || busy} onClick={save}>
                {busy
                  ? "Exporting…"
                  : num
                    ? "Add numbers & download"
                    : water
                      ? "Add watermark & download"
                      : "Apply & download"}
              </Button>
            )}
          </>
        )
      }
    >
      {!doc ? (
        <PdfInput
          state={state}
          description={
            num
              ? "Add page numbers in any corner, with your own format and starting number."
              : water
                ? "Stamp CONFIDENTIAL, DRAFT or your own text across every page."
                : "Add headers, footers, dates or Bates numbers to every page."
          }
        />
      ) : (
        <div
          className={"stamp-workspace " + (header ? "stamp-header-layout" : "")}
        >
          {(error || issue) && (
            <Alert className="stamp-error">
              <AlertDescription>{error || issue}</AlertDescription>
            </Alert>
          )}
          {header ? (
            <>
              <Card className="stamp-card">
                <strong>
                  {filename} · {count} pages
                </strong>
                <div className="stamp-slots">
                  {positions.map((_, i) =>
                    text("slot" + i, undefined, "text", "–"),
                  )}
                </div>
                <small>
                  Tokens{" "}
                  <code>
                    {"{page} {pages} {date} {isodate} {time} {file} {bates}"}
                  </code>
                </small>
              </Card>
              <Card className="stamp-card">
                <div className="stamp-fields">
                  {text("pages", "all, 2-, odd, 1-3, 7")}
                  {text("start", undefined, "number")}
                  {text("date", undefined, "date")}
                  <ChoiceRow
                    label="Font"
                    values={["Sans", "Serif", "Mono"]}
                    value={String(o.font)}
                    set={(s) => setOpt("font", s)}
                  />
                  {id === "pdf-bates" && (
                    <>
                      {text("prefix")}
                      {text("digits", undefined, "number")}
                    </>
                  )}
                </div>
                {amount("size", "pt")}
                {amount("margin", "pt")}
                {color}
              </Card>
            </>
          ) : (
            <Card className="stamp-card">
              {text(
                water ? "text" : "format",
                num
                  ? "{n} is the page number, {total} the last number"
                  : undefined,
              )}
              {samples(
                water ? waterStyles : numberStyles,
                water ? "text" : "format",
              )}
              <div className={"stamp-fields " + (num ? "stamp-slots" : "")}>
                {num ? text("start", undefined, "number") : color}
                {text(
                  "pages",
                  num ? "“all” or e.g. 2-" : "“all” or ranges like 1-3, 5",
                )}
                {num && color}
              </div>
              {amount("size", "pt")}
              {water ? (
                <>
                  {amount("opacity", "%")}
                  {amount("angle", "°")}
                </>
              ) : (
                amount("margin", "pt")
              )}
            </Card>
          )}
          <StampPreview
            kind={kind}
            o={o}
            labels={labels}
            choose={(s) => setOpt("position", s)}
          />
        </div>
      )}
    </BenchFrame>
  )
}
