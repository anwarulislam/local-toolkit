"use client"
import { useState, useEffect } from "react"
import { describeTool, runTool, type Options, type Result } from "@/core"
import { BenchFrame } from "../bench-frame"
import { Button } from "../ui/button"
import { FilePicker } from "../file-picker"
import { Inspector } from "../inspector"
import { useLocalFile } from "../use-local-file"
import { LayoutPreview } from "./layout-preview"
import { downloadResult } from "./use-document"
export function OfficePage({ id }: { id: string }) {
  const spec = describeTool(id),
    local = useLocalFile(id, spec.accept),
    file = local.file,
    [open, panel] = useState(true),
    [o, set] = useState<Options>(() =>
      Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
    ),
    [reply, done] = useState<{
      file: File
      o: Options
      r?: Result
      e?: string
    }>()
  useEffect(() => {
    if (!file) return
    const c = new AbortController()
    const timer = setTimeout(() => {
      runTool(id, file, o, { signal: c.signal })
        .then((r) => {
          if (!c.signal.aborted) done({ file, o, r })
        })
        .catch((e) => {
          if (!c.signal.aborted) done({ file, o, e: String(e) })
        })
    }, 120)
    return () => {
      clearTimeout(timer)
      c.abort()
    }
  }, [file, o, id])
  const current = reply?.file === file && reply?.o === o ? reply : undefined,
    r = current?.r
  return (
    <BenchFrame
      id={id}
      status={
        current?.e ||
        (r
          ? "Ready to save"
          : file
            ? "Converting on this device…"
            : local.hint || "Ready")
      }
      commands={
        file && (
          <>
            <Button variant="outline" onClick={local.close}>
              New file
            </Button>
            <Button
              disabled={!r}
              onClick={() => r && downloadResult(r.value, r.mime, r.filename)}
            >
              Save as PDF
            </Button>
          </>
        )
      }
      inspector={
        file &&
        !!spec.fields.length && (
          <Inspector
            spec={spec}
            name="Page setup"
            options={o}
            change={(k, v) => set({ ...o, [k]: v })}
            open={open}
            setOpen={panel}
          />
        )
      }
    >
      <div className="tool-stage">
        {!file ? (
          <FilePicker
            title={"Drop a " + id.split("-")[0].toUpperCase() + " file"}
            label="Choose document"
            description="Convert to PDF on this device."
            accept={spec.accept}
            onFiles={local.load}
          />
        ) : current?.e ? (
          <p role="alert">{current.e}</p>
        ) : r ? (
          <LayoutPreview blob={r.value as Blob} />
        ) : (
          <p role="status">Converting {file.name}…</p>
        )}
      </div>
    </BenchFrame>
  )
}
