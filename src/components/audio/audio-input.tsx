"use client"
import { FilePicker, Shortcut } from "../file-picker"
import { Alert, AlertDescription } from "../ui/alert"
export function AudioInput({
  accept,
  state,
  title,
  description,
}: {
  accept: string
  state: {
    file: File | null
    error?: string
    hint: string
    load: (f: File[]) => void
  }
  title: string
  description: string
}) {
  return (
    <div className="canvas-zone">
      {state.error && (
        <Alert>
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      {state.hint && <p>Choose {state.hint} again to continue.</p>}
      {state.file && !state.error ? (
        <small>Decoding audio…</small>
      ) : (
        <FilePicker
          title={title}
          label="Open local audio"
          description={description}
          accept={accept}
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
