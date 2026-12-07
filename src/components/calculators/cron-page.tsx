"use client"
import { useEditorModel } from "../editors/use-editor-model"
import { ToolInput } from "../editors/tool-form"
import { BenchFrame } from "../bench-frame"
import { Card } from "../ui/card"
import { Button } from "../ui/button"
import { schedules } from "@/core/engines/time-zone-specs"
export function CronPage({ id }: { id: string }) {
  const { source, change, job, status } = useEditorModel(id),
    d = job.result ? JSON.parse(String(job.result.value)) : null,
    parts = source.trim().split(/\s+/),
    names = ["Minute", "Hour", "Day (month)", "Month", "Day (week)"]
  if (parts.length === 6) names.unshift("Second")
  return (
    <BenchFrame id={id} status={status}>
      <div className="worksheet-layout">
        <div className="grid content-start gap-3">
          <Card className="p-4">
            <ToolInput label="Cron expression" value={source} change={change} />
            <div className="flex flex-wrap gap-2">
              {parts.map((v, i) => (
                <div className="rounded-md border p-2 text-center" key={i}>
                  <b>{v}</b>
                  <small className="block">{names[i]}</small>
                </div>
              ))}
            </div>
            <p>{job.error || d?.description}</p>
          </Card>
          {d && (
            <Card className="p-4">
              <h2>Next runs (your time zone)</h2>
              {d.times.map((v: string) => (
                <time key={v} dateTime={v}>
                  {new Date(v).toLocaleString(undefined, {
                    weekday: "short",
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </time>
              ))}
            </Card>
          )}
        </div>
        <Card className="audio-card">
          <h2>Examples</h2>
          {Object.entries(schedules).map(([v, n]) => (
            <Button
              key={v}
              variant="outline"
              className="justify-between"
              onClick={() => change(v)}
            >
              <code>{v}</code>
              {n}
            </Button>
          ))}
          <small>
            Use a leading sixth field for seconds. Lists, ranges, steps and day
            or month names are supported.
          </small>
        </Card>
      </div>
    </BenchFrame>
  )
}
