"use client"
import { useState, useRef, useEffect } from "react"
import { describeTool } from "@/core/manifest"
import { renderFormats } from "@/core/engines/pdf-render-specs"
import { pdfSelection, renderPdf } from "@/core/engines/pdf-render"
import { useDocument, downloadResult } from "./use-document"
import { PdfInput } from "./pdf-input"
import { BenchFrame } from "../bench-frame"
import { Button } from "../ui/button"
import { Field, FieldLabel, FieldDescription } from "../ui/field"
import { Input } from "../ui/input"
import { Slider } from "../ui/slider"
import { Progress } from "../ui/progress"
import { Card, CardContent } from "../ui/card"
import { Segments } from "../editors/codec-workspace"
export function PdfRasterPage({ id }: { id: string }) {
  const state = useDocument(id),
    { file, doc } = state,
    spec = describeTool(id),
    defaults = () =>
      Object.fromEntries(spec.fields.map((f) => [f.key, f.initial]))
  const [opts, setOpts] = useState(defaults),
    [busy, setBusy] = useState(false),
    [percent, setPercent] = useState(0),
    [error, setError] = useState(""),
    task = useRef<AbortController | null>(null)
  useEffect(() => {
    setOpts(defaults())
    setBusy(false)
    setPercent(0)
    setError("")
    return () => {
      task.current?.abort()
      task.current = null
    }
  }, [file])
  let selection: number[] = [],
    invalid = ""
  if (doc)
    try {
      selection = pdfSelection(String(opts.pages), doc.numPages)
    } catch (e) {
      invalid = e instanceof Error ? e.message : String(e)
    }
  const change = (key: string, value: string | number) => {
    setError("")
    setOpts((o) => ({ ...o, [key]: value }))
  }
  async function convert() {
    if (!file || !doc || busy || !selection.length) return
    const ctrl = new AbortController()
    task.current = ctrl
    setBusy(true)
    setPercent(0)
    setError("")
    try {
      const res = await renderPdf(doc, opts, file.name.replace(/\.pdf$/i, ""), {
        signal: ctrl.signal,
        onItem: (item) => {
          if (task.current === ctrl)
            setPercent(Math.round((100 * (item.index + 1)) / selection.length))
        },
      })
      if (!ctrl.signal.aborted)
        downloadResult(res.value, res.mime, res.filename)
    } catch (e) {
      if (!ctrl.signal.aborted)
        setError(e instanceof Error ? e.message : String(e))
    } finally {
      if (task.current === ctrl) {
        task.current = null
        setBusy(false)
      }
    }
  }
  return (
    <BenchFrame
      id={id}
      commands={
        file && (
          <>
            <Button variant="ghost" onClick={state.close}>
              Close
            </Button>
            {doc && (
              <Button onClick={convert} disabled={busy || !selection.length}>
                Convert {selection.length}{" "}
                {selection.length === 1 ? "page" : "pages"}
              </Button>
            )}
          </>
        )
      }
      status={
        state.error ||
        error ||
        invalid ||
        (busy
          ? "Converting pages…"
          : doc
            ? selection.length +
              " of " +
              doc.numPages +
              " pages at " +
              opts.resolution
            : "Open a PDF")
      }
    >
      {doc && file ? (
        <div className="pdf-raster-form">
          <p>
            <strong>{file.name}</strong> · {doc.numPages} pages ·{" "}
            {(file.size / 1024).toFixed(1)} KB
          </p>
          <Card>
            <CardContent>
              <fieldset className="pdf-raster-fields" disabled={busy}>
                <Segments
                  caption
                  label="Format"
                  choices={renderFormats}
                  value={String(opts.format)}
                  change={(v) => change("format", v)}
                />
                <Segments
                  caption
                  label="Resolution"
                  choices={["72 DPI", "150 DPI", "200 DPI", "300 DPI"]}
                  value={String(opts.resolution)}
                  change={(v) => change("resolution", v)}
                />
                {opts.format !== renderFormats[0] && (
                  <Field>
                    <FieldLabel htmlFor="pdf-quality">Quality (%)</FieldLabel>
                    <Input
                      id="pdf-quality"
                      type="number"
                      min={30}
                      max={100}
                      value={Number(opts.quality)}
                      onChange={(e) => {
                        const v = e.target.valueAsNumber
                        if (Number.isInteger(v) && v >= 30 && v <= 100)
                          change("quality", v)
                      }}
                    />
                    <Slider
                      thumbLabel="Quality slider"
                      min={30}
                      max={100}
                      value={[Number(opts.quality)]}
                      onValueChange={(v) =>
                        change("quality", Array.isArray(v) ? v[0] : v)
                      }
                    />
                  </Field>
                )}
                <Field>
                  <FieldLabel htmlFor="pdf-pages">Pages</FieldLabel>
                  <Input
                    id="pdf-pages"
                    placeholder={`All (1–${doc.numPages})`}
                    value={String(opts.pages)}
                    onChange={(e) => change("pages", e.target.value)}
                  />
                  <FieldDescription>
                    Leave empty for all pages, or enter a range such as 1–3, 8.
                  </FieldDescription>
                </Field>
              </fieldset>
            </CardContent>
          </Card>
          {(error || invalid) && <p role="alert">{error || invalid}</p>}
          {busy && (
            <>
              <Progress aria-label="Converting pages" value={percent} />
              <Button variant="outline" onClick={() => task.current?.abort()}>
                Cancel
              </Button>
            </>
          )}
          <p className="text-xs text-muted-foreground">
            A Letter or A4 page at 300 DPI is approximately 2550 × 3300 pixels.
            PDF.js renders it on this device.
          </p>
        </div>
      ) : (
        <PdfInput
          state={state}
          title="Drop a PDF to convert to images"
          description="Export pages at 72–300 DPI. Multiple selected pages download in a ZIP."
        />
      )}
    </BenchFrame>
  )
}
