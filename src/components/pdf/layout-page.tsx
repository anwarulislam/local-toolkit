"use client"
import { useState, useMemo, useEffect, useRef } from "react"
import { describeTool, type Options, type Result } from "@/core"
import { layoutTips } from "@/core/engines/pdf-layout-specs"
import { stampPages } from "@/core/engines/pdf-stamp-text"
import { BenchFrame } from "../bench-frame"
import { Button } from "../ui/button"
import { Card } from "../ui/card"
import { Checkbox } from "../ui/checkbox"
import { Field, FieldLabel } from "../ui/field"
import { Input } from "../ui/input"
import { Amount } from "../codes/controls"
import { ChoiceRow } from "../inspector"
import { MenuSelect } from "../menu-select"
import { Alert, AlertDescription } from "../ui/alert"
import { downloadResult, useDocument } from "./use-document"
import { PdfInput } from "./pdf-input"
import { LayoutPreview } from "./layout-preview"
export function LayoutPage({ id }: { id: string }) {
  const spec = describeTool(id),
    defaults = useMemo(
      () => Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
      [spec],
    ),
    [o, set] = useState<Options>(defaults),
    state = useDocument(id),
    { file, doc } = state,
    [reply, setReply] = useState<{
      file: File
      o: Options
      r?: Result
      e?: string
    } | null>(null),
    [detect, setDetect] = useState(""),
    [scanning, setScanning] = useState(false),
    last = useRef<AbortController | null>(null)
  useEffect(() => {
    set(defaults)
    setDetect("")
    setScanning(false)
    return () => last.current?.abort()
  }, [file, defaults])
  useEffect(() => {
    if (!file || !doc) return
    let worker: Worker | undefined
    const timer = setTimeout(() => {
      worker = new Worker(new URL("../../core/worker.ts", import.meta.url))
      worker.onmessage = ({ data }) => {
        setReply({
          file,
          o,
          ...(data.ok ? { r: data.result } : { e: data.error }),
        })
        worker?.terminate()
      }
      worker.onerror = () => {
        setReply({ file, o, e: "Could not create the layout." })
        worker?.terminate()
      }
      worker.postMessage({ id, input: file, options: o })
    }, 120)
    return () => {
      clearTimeout(timer)
      worker?.terminate()
    }
  }, [file, doc, o, id])
  const matching = reply?.file === file && reply?.o === o,
    r = matching ? reply?.r : undefined,
    error = matching ? reply?.e : "",
    setOpt = (k: string, v: string | number | boolean) =>
      set((p) => ({ ...p, [k]: v }))
  async function automatic() {
    if (!doc) return
    const c = new AbortController()
    last.current?.abort()
    last.current = c
    setDetect("")
    setScanning(true)
    try {
      const { whiteMargins } = await import("@/core/engines/pdf-white-margins"),
        sel = stampPages(String(o.pages), doc.numPages)
      if (!sel.length) throw new Error("No pages match this selection.")
      const v = await whiteMargins(doc, sel[0] + 1, c.signal)
      if (!c.signal.aborted) set((prev) => ({ ...prev, ...v }))
    } catch (e) {
      if (!c.signal.aborted)
        setDetect(e instanceof Error ? e.message : "Could not detect margins.")
    } finally {
      if (!c.signal.aborted) setScanning(false)
    }
  }
  return (
    <BenchFrame
      id={id}
      status={
        r
          ? r.metrics?.Pages +
            " pages · " +
            Math.ceil((r.value as Blob).size / 1024) +
            " KB"
          : file
            ? "Preparing layout…"
            : "Open a PDF"
      }
      commands={
        file && (
          <>
            <Button size="sm" variant="outline" onClick={state.close}>
              Close
            </Button>
            {doc && (
              <Button
                size="sm"
                disabled={!r}
                onClick={() => r && downloadResult(r.value, r.mime, r.filename)}
              >
                Download PDF
              </Button>
            )}
          </>
        )
      }
    >
      {!doc ? (
        <PdfInput
          state={state}
          description="Pages are processed in this browser and stay on your device."
        />
      ) : (
        <div className="pdf-layout-workspace">
          {(error || detect) && (
            <Alert className="stamp-error">
              <AlertDescription>{error || detect}</AlertDescription>
            </Alert>
          )}
          <Card className="stamp-card">
            <strong>{file?.name}</strong>
            <div className="layout-fields">
              {spec.fields.map((f) => {
                const value = String(o[f.key]),
                  setV = (v: string) => setOpt(f.key, v),
                  inputId = "layout-" + f.key
                if (f.type === "number")
                  return (
                    <Amount
                      key={f.key}
                      label={f.label}
                      min={f.min}
                      max={f.max}
                      step={f.step}
                      value={Number(o[f.key])}
                      change={(v) => setOpt(f.key, v)}
                    />
                  )
                if (f.type === "boolean")
                  return (
                    <Field
                      key={f.key}
                      orientation="horizontal"
                      className="layout-full"
                    >
                      <Checkbox
                        id={inputId}
                        checked={!!o[f.key]}
                        onCheckedChange={(v) => setOpt(f.key, v === true)}
                      />
                      <FieldLabel htmlFor={inputId}>{f.label}</FieldLabel>
                    </Field>
                  )
                if (f.type === "select" && f.key !== "paper")
                  return (
                    <div
                      key={f.key}
                      className={
                        ["per", "mode"].includes(f.key) ? "layout-full" : ""
                      }
                    >
                      <ChoiceRow
                        label={f.label}
                        values={f.choices}
                        value={value}
                        set={setV}
                      />
                    </div>
                  )
                return (
                  <div
                    key={f.key}
                    className={
                      f.key === "pages" && id !== "pdf-n-up"
                        ? "layout-full"
                        : ""
                    }
                  >
                    {f.key === "pages" && id === "pdf-crop" && (
                      <Button
                        variant="outline"
                        disabled={scanning}
                        onClick={automatic}
                      >
                        {scanning ? "Detecting…" : "Detect white margins"}
                      </Button>
                    )}
                    <Field>
                      <FieldLabel htmlFor={inputId}>{f.label}</FieldLabel>
                      {f.type === "select" ? (
                        <MenuSelect
                          id={inputId}
                          label={f.label}
                          options={f.choices}
                          value={value}
                          change={setV}
                        />
                      ) : (
                        <>
                          <Input
                            id={inputId}
                            value={value}
                            onChange={(e) => setV(e.target.value)}
                          />
                          <small>all, 1-4, odd, 2-</small>
                        </>
                      )}
                    </Field>
                  </div>
                )
              })}
            </div>
            {layoutTips[id] && <small>{layoutTips[id]}</small>}
          </Card>
          <LayoutPreview
            blob={r?.value instanceof Blob ? r.value : undefined}
          />
        </div>
      )}
    </BenchFrame>
  )
}
