"use client"
import { FilePicker, Shortcut } from "../file-picker"
import { Alert, AlertDescription } from "../ui/alert"
import type { useDocument } from "./use-document"
export function PdfInput({
  state,
  title = "Drop a PDF",
  description,
}: {
  state: ReturnType<typeof useDocument>
  title?: string
  description: string
}) {
  return (
    <div className="canvas-zone">
      {state.hint && <p>Choose {state.hint} again to continue.</p>}
      {state.error && (
        <Alert>
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      {state.file && !state.error ? (
        <p>Opening PDF…</p>
      ) : (
        <FilePicker
          label="Open a local PDF"
          title={title}
          description={description}
          accept=".pdf,application/pdf"
          onFiles={state.load}
        >
          <span className="paste-hint">
            or paste <Shortcut letter="V" />
          </span>
        </FilePicker>
      )}
    </div>
  )
}
