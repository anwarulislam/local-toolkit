"use client"
import { useEffect, useState } from "react"
import { describeTool, runTool, type Options } from "@/core"
import { permissions } from "@/core/engines/pdf-protection-specs"
import { BenchFrame } from "../bench-frame"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { Field, FieldLabel } from "../ui/field"
import { ToolControl } from "../editors/tool-form"
import { usePdfFile } from "./use-pdf-file"
import { downloadResult } from "./use-document"
import { PdfInput } from "./pdf-input"
function Password({
  label,
  value,
  change,
}: {
  label: string
  value: string
  change: (v: string) => void
}) {
  const [show, set] = useState(false)
  return (
    <Field>
      <FieldLabel>
        {label}
        <Input
          aria-label={label}
          autoComplete="off"
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => change(e.target.value)}
        />
      </FieldLabel>
      <Button
        size="sm"
        variant="ghost"
        aria-label={(show ? "Hide " : "Show ") + label}
        onClick={() => set(!show)}
      >
        {show ? "Hide" : "Show"}
      </Button>
    </Field>
  )
}
export function ProtectionPage({ id }: { id: string }) {
  const local = usePdfFile(id),
    { file } = local
  return file ? (
    <ProtectionForm
      key={file.name + file.lastModified}
      id={id}
      file={file}
      close={local.close}
    />
  ) : (
    <BenchFrame id={id} status="Open a PDF">
      <PdfInput
        state={local}
        description="Choose a PDF to manage its password and permissions on this device."
      />
    </BenchFrame>
  )
}
function ProtectionForm({
  id,
  file,
  close,
}: {
  id: string
  file: File
  close: () => void
}) {
  const spec = describeTool(id),
    [o, set] = useState<Options>(() =>
      Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
    ),
    [confirm, confirmation] = useState(""),
    [busy, working] = useState(false),
    [error, fail] = useState(""),
    [encrypted, inspect] = useState<boolean | null>(null)
  useEffect(() => {
    let active = true
    import("pdf-lib")
      .then(
        async ({ PDFDocument }) =>
          (
            await PDFDocument.load(await file.arrayBuffer(), {
              ignoreEncryption: true,
              updateMetadata: false,
            })
          ).isEncrypted,
      )
      .then((v) => {
        if (active) inspect(v)
      })
      .catch(() => {
        if (active) fail("Could not read the PDF.")
      })
    return () => {
      active = false
    }
  }, [file])
  const action =
    id === "pdf-unlock"
      ? "Unlock"
      : id === "pdf-restrict"
        ? "Restrict"
        : "Protect"
  async function save() {
    working(true)
    fail("")
    try {
      const r = await runTool(id, file, o)
      downloadResult(r.value, r.mime, r.filename)
    } catch (e) {
      fail(String(e))
    } finally {
      working(false)
    }
  }
  return (
    <BenchFrame
      id={id}
      status={
        encrypted === null
          ? "Opening PDF…"
          : encrypted
            ? "Encrypted"
            : "Not encrypted"
      }
      commands={
        <>
          <Button disabled={busy} variant="outline" onClick={close}>
            Close
          </Button>
          <Button
            disabled={
              busy ||
              !!(
                id !== "pdf-unlock" &&
                (confirm !== o.password ||
                  (!o.password && id !== "pdf-restrict"))
              )
            }
            onClick={save}
          >
            {action} &amp; download
          </Button>
        </>
      }
    >
      <div className="tool-stage">
        <section className="panel">
          <h2>{file.name}</h2>
          <p>
            {encrypted === null
              ? "Reading encryption status…"
              : encrypted
                ? "Encrypted"
                : "Not encrypted"}
          </p>
          {spec.fields
            .filter(
              (f) =>
                o.restrict ||
                (!Object.hasOwn(permissions, f.key) && f.key !== "owner"),
            )
            .map((f) => {
              const change = (v: string | number | boolean) =>
                set({ ...o, [f.key]: v })
              return f.type === "text" ? (
                <div key={f.key}>
                  <Password
                    label={f.label}
                    value={String(o[f.key])}
                    change={change}
                  />
                  {f.key === "password" && (
                    <Password
                      label="Confirm password"
                      value={confirm}
                      change={confirmation}
                    />
                  )}
                </div>
              ) : (
                <ToolControl key={f.key} f={f} v={o[f.key]} change={change} />
              )
            })}
          {o.restrict && (
            <p>
              PDF readers decide how to enforce permissions. An open password
              protects the document contents.
            </p>
          )}
          {error && <p role="alert">{error}</p>}
        </section>
      </div>
    </BenchFrame>
  )
}
