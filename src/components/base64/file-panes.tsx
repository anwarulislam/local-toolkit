"use client"
import { useState, useEffect } from "react"
import { runTool, type Result } from "@/core"
import { encFormats } from "@/core/engines/base64-specs"
import { FilePicker } from "../file-picker"
import { Segments } from "../editors/codec-workspace"
import { Card } from "../ui/card"
import { Textarea } from "../ui/textarea"
import { ToolInput } from "../editors/tool-form"
import { Button } from "../ui/button"
import { CopyButton } from "../copy-button"
import { downloadResult } from "../pdf/use-document"
export function Base64FilePanes({
  id,
  file,
  load,
  clear,
  note,
}: {
  id: string
  file: File | null
  load: (fs: File[]) => void
  clear: () => void
  note: (s: string) => void
}) {
  const [format, F] = useState("Base64"),
    [out, O] = useState(""),
    [raw, Q] = useState(""),
    [decoded, D] = useState<Result | null>(null),
    [error, E] = useState("")
  useEffect(() => {
    let live = true
    O("")
    if (file)
      void runTool(id, file, { direction: "Encode", format })
        .then((r) => {
          if (live) {
            O(String(r.value))
            note(file.name + " · " + r.metrics?.status)
          }
        })
        .catch((e) => {
          if (live) note(String(e))
        })
    else note("Drop a file to encode")
    return () => {
      live = false
    }
  }, [file, format, id, note])
  useEffect(() => {
    let live = true
    D(null)
    E("")
    if (raw.trim())
      void runTool(id, raw, { direction: "Decode", output: "File" })
        .then((r) => {
          if (live) D(r)
        })
        .catch((e) => {
          if (live) E(e.message)
        })
    return () => {
      live = false
    }
  }, [raw, id])
  return (
    <div className="editor-panes">
      <Card className="audio-card">
        <h2>File → Base64</h2>
        {file ? (
          <>
            <div className="flex items-center justify-between">
              <b>{file.name}</b>
              <Button variant="ghost" onClick={clear}>
                Remove
              </Button>
            </div>
            <Segments
              label="Encoding"
              value={format}
              choices={encFormats}
              change={F}
            />
            <Textarea readOnly aria-label="Base64 output" value={out} />
            <CopyButton label="Copy Base64" text={out} />
          </>
        ) : (
          <FilePicker
            label="Open file to encode"
            title="Drop a file to encode"
            description="Your files stay on this device."
            onFiles={load}
          />
        )}
      </Card>
      <Card className="audio-card">
        <h2>Base64 → file</h2>
        <ToolInput multi label="Base64 or data URL" value={raw} change={Q} />
        {error && <p role="alert">{error}</p>}
        <Button
          disabled={!decoded}
          onClick={() =>
            decoded &&
            downloadResult(decoded.value, decoded.mime, decoded.filename)
          }
        >
          Download decoded file
        </Button>
      </Card>
    </div>
  )
}
