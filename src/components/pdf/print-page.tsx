"use client"
import { useMemo, useRef, useState } from "react"
import { runTool, describeTool, type Options } from "@/core"
import { printPreview } from "@/core/engines/print"
import { BenchFrame } from "../bench-frame"
import { Inspector } from "../inspector"
import { Textarea } from "../ui/textarea"
import { Button } from "../ui/button"
import { useTextSource } from "../editors/use-text-source"
import { downloadResult } from "./use-document"
export function PrintPage({ id }: { id: string }) {
  const spec = describeTool(id),
    [s, edit] = useState(spec.example || ""),
    source = useTextSource(id, edit),
    [o, set] = useState<Options>(() =>
      Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
    ),
    [open, panel] = useState(true),
    [error, fail] = useState(""),
    [busy, working] = useState(false),
    frame = useRef<HTMLIFrameElement>(null),
    html = useMemo(() => printPreview(s, o), [s, o])
  async function save() {
    working(true)
    fail("")
    try {
      const r = await runTool(id, s, o)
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
      status={source.notice || error || s.split("\n").length + " lines"}
      commands={
        <>
          <Button
            variant="outline"
            disabled={!s.trim()}
            onClick={() => frame.current?.contentWindow?.print()}
          >
            Print / Save as PDF
          </Button>
          {o.source === "Text" && (
            <Button disabled={busy || !s.trim()} onClick={save}>
              Download PDF
            </Button>
          )}
        </>
      }
      inspector={
        <Inspector
          name="PDF layout"
          spec={{
            ...spec,
            fields: o.source === "Text" ? spec.fields : spec.fields.slice(0, 3),
          }}
          open={open}
          setOpen={panel}
          options={o}
          change={(k, v) => set({ ...o, [k]: v })}
        />
      }
    >
      <div
        className="editor-workspace"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          void source.load(e.dataTransfer.files[0])
        }}
      >
        <div className="editor-panes">
          <section className="editor-pane">
            <label htmlFor="document-source">Source</label>
            <Textarea
              id="document-source"
              value={s}
              onChange={(e) => {
                source.cancel()
                edit(e.target.value)
              }}
            />
          </section>
          <section className="editor-pane">
            <iframe
              title="Print preview"
              ref={frame}
              sandbox="allow-same-origin allow-modals"
              srcDoc={html}
            />
          </section>
        </div>
        {error && <p role="alert">{error}</p>}
      </div>
    </BenchFrame>
  )
}
