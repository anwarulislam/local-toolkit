"use client"
import { useEditorModel } from "../editors/use-editor-model"
import { TextPanes } from "../editors/text-panes"
import { ToolInput } from "../editors/tool-form"
import { Segments } from "../editors/codec-workspace"
import { CleanCheck } from "../editors/cleaner-page"
import { redactions, replacementModes } from "@/core/engines/privacy-specs"
import { BenchFrame } from "../bench-frame"
export function RedactorPage({ id }: { id: string }) {
  const { source, change, o, update, job, status } = useEditorModel(id),
    r = job.result,
    count = JSON.parse(String(r?.metrics?.counts || "{}")),
    rows: { start: number; end: number; key: string }[] = JSON.parse(
      String(r?.metrics?.matches || "[]"),
    )
  let last = 0
  const preview = rows.flatMap((v, i) => {
    const prefix = source.slice(last, v.start)
    last = v.end
    return [
      prefix,
      <mark key={i} title={v.key}>
        {source.slice(v.start, v.end)}
      </mark>,
    ]
  })
  return (
    <BenchFrame id={id} status={status}>
      <div className="editor-workspace overflow-auto">
        <div className="editor-toolbar">
          {Object.entries(redactions).map(([k, n]) => (
            <CleanCheck
              key={k}
              label={n + (count[k] ? " (" + count[k] + ")" : "")}
              v={!!o[k]}
              set={(v) => update(k, v)}
            />
          ))}
          <Segments
            caption
            label="Replace with"
            choices={replacementModes}
            value={String(o.style)}
            change={(v) => update("style", v)}
          />
        </div>
        <TextPanes
          id={id}
          source={source}
          change={change}
          sourceLabel="Input"
          resultLabel="Redacted"
          result={String(r?.value || "")}
        />
        <ToolInput
          label="Also redact these words or names (one per line)"
          multi
          value={String(o.words)}
          change={(v) => update("words", v)}
        />
        <h2>Highlighted matches</h2>
        <pre className="whitespace-pre-wrap break-words">
          {preview}
          {source.slice(last)}
        </pre>
        <small>
          Inspect the result before sharing. Automatic matching can miss
          sensitive details.
        </small>
      </div>
    </BenchFrame>
  )
}
