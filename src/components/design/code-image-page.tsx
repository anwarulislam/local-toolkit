"use client"
import { useState } from "react"
import { codeImageSpecs } from "@/core/engines/code-image-specs"
import { validate } from "@/core/types"
import { BenchFrame } from "../bench-frame"
import { Inspector } from "../inspector"
import { Button } from "../ui/button"
import { Textarea } from "../ui/textarea"
import { useTextSource } from "../editors/use-text-source"
import { useToolPreview } from "../use-tool-preview"
import { useObjectUrl } from "../use-image-job"
import { downloadResult } from "../pdf/use-document"
export function CodeImagePage({ id }: { id: string }) {
  const spec = codeImageSpecs[0],
    [code, edit] = useState(spec.example!),
    [options, set] = useState(() => validate(spec.fields, {})),
    [open, show] = useState(true),
    [notice, tell] = useState("")
  const source = useTextSource(id, edit),
    preview = useToolPreview(id, code, options),
    result = preview?.result,
    blob = result?.value instanceof Blob ? result.value : null,
    url = useObjectUrl(blob)
  async function copy() {
    if (blob)
      try {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": blob }),
        ])
        tell("Image copied.")
      } catch {
        tell("Clipboard unavailable. Use Export PNG to save the image.")
      }
  }
  return (
    <BenchFrame
      id={id}
      status={
        notice ||
        source.notice ||
        preview?.error ||
        (result
          ? result.metrics?.Language + " · " + result.metrics?.Lines + " lines"
          : "Rendering preview…")
      }
      commands={
        <>
          <Button variant="outline" disabled={!blob} onClick={copy}>
            Copy image
          </Button>
          <Button
            disabled={!blob}
            onClick={() =>
              blob && downloadResult(blob, "image/png", "code.png")
            }
          >
            Export PNG
          </Button>
        </>
      }
      inspector={
        <Inspector
          name="Code to Image"
          spec={spec}
          options={options}
          open={open}
          setOpen={show}
          change={(key, value) => set({ ...options, [key]: value })}
        />
      }
    >
      <div className="tool-stage grid gap-4">
        <label>
          Code
          <Textarea
            className="min-h-40 font-mono"
            value={code}
            onChange={(e) => {
              edit(e.target.value)
              tell("")
            }}
            spellCheck={false}
          />
        </label>
        {url && (
          <img
            className="mx-auto max-w-full"
            src={url}
            alt="Rendered code preview"
          />
        )}
      </div>
    </BenchFrame>
  )
}
