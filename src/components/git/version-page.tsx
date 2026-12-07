"use client"
import { useEditorModel } from "../editors/use-editor-model"
import { useTextSource } from "../editors/use-text-source"
import { ToolInput } from "../editors/tool-form"
import { BenchFrame } from "../bench-frame"
import { Card } from "../ui/card"
import { Alert, AlertDescription } from "../ui/alert"
export function VersionPage({ id }: { id: string }) {
  const { source, change, o, update, job, status } = useEditorModel(id),
    data = job.result ? JSON.parse(String(job.result.value)) : null
  useTextSource(id, change)
  return (
    <BenchFrame id={id} status={status}>
      <div className="worksheet-layout">
        <Card className="audio-card">
          <ToolInput label="Version" value={source} change={change} />
          <ToolInput
            label="Compare with"
            value={String(o.compare)}
            change={(v) => update("compare", v)}
          />
          <ToolInput
            label="Range"
            value={String(o.range)}
            change={(v) => update("range", v)}
          />
          <small>Use ^, ~, comparisons, x, || or a hyphen range.</small>
        </Card>
        <div className="grid content-start gap-3">
          {job.error && (
            <Alert>
              <AlertDescription>{job.error}</AlertDescription>
            </Alert>
          )}
          {data && (
            <>
              {["Parts", "Next version"].map((v, i) => (
                <Card key={v} className="audio-card">
                  <h2>{v}</h2>
                  {i === 1 && (
                    <ToolInput
                      label="Pre-release identifier"
                      value={String(o.pre)}
                      change={(v) => update("pre", v)}
                    />
                  )}
                  <dl>
                    {Object.entries(i ? data.next : data.parts).map(
                      ([k, r]) => (
                        <div
                          key={k}
                          className="flex justify-between gap-3 border-b py-1"
                        >
                          <dt>{k}</dt>
                          <dd className="font-mono">{String(r)}</dd>
                        </div>
                      ),
                    )}
                  </dl>
                </Card>
              ))}
              {["Comparison", "Range check"].map((v, i) => (
                <Card key={v} className="audio-card">
                  <h2>{v}</h2>
                  <p>{i ? data.range : data.comparison}</p>
                </Card>
              ))}
            </>
          )}
        </div>
      </div>
    </BenchFrame>
  )
}
