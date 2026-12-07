"use client"
import { useState } from "react"
import { BenchFrame } from "../bench-frame"
import { CopyButton } from "../copy-button"
import { Textarea } from "../ui/textarea"
import { Card, CardContent } from "../ui/card"
import { Label } from "../ui/label"
import { Progress } from "../ui/progress"
import { Alert, AlertDescription } from "../ui/alert"
import { useTextSource } from "../editors/use-text-source"
import { useTextJob } from "../editors/use-text-job"
import type { postCount } from "@/core/engines/post-count"
import { postCountSpecs } from "@/core/engines/post-count-specs"
const noOptions = {}
export function PostCounterPage() {
  const spec = postCountSpecs[0],
    [text, set] = useState(spec.example ?? ""),
    job = useTextJob(spec.id, text, noOptions),
    r = job.result
      ? (JSON.parse(String(job.result.value)) as ReturnType<typeof postCount>)
      : null,
    { load, notice, cancel } = useTextSource(spec.id, set)
  return (
    <BenchFrame id={spec.id} status={r?.status || "Counting…"}>
      <div className="business-board">
        <Card>
          <CardContent
            onDrop={(e) => {
              e.preventDefault()
              e.stopPropagation()
              void load(e.dataTransfer.files[0])
            }}
            onDragOver={(e) => e.preventDefault()}
          >
            <Label htmlFor="post-text">Your post</Label>
            <Textarea
              className="my-2 min-h-64"
              id="post-text"
              value={text}
              onChange={(e) => {
                cancel()
                set(e.target.value)
              }}
            />
            <div className="flex items-center justify-between gap-2">
              <CopyButton label="Copy post" text={text} />
              <small>
                {r?.characters ?? 0} characters · {r?.words ?? 0} words
              </small>
            </div>
            {(notice || job.error) && (
              <Alert>
                <AlertDescription>{notice || job.error}</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            {r?.rows.map(({ label, used, limit, hint }) => (
              <section
                key={label}
                className="post-limit"
                aria-label={label}
                data-over={used > limit}
              >
                <div>
                  <strong>{label}</strong>
                  <span>
                    {used.toLocaleString("en-US")} /{" "}
                    {limit.toLocaleString("en-US")}
                  </span>
                </div>
                <Progress
                  aria-label={label}
                  value={Math.min(100, (100 * used) / limit)}
                />
                {used > limit ? (
                  <small>{used - limit} over the limit</small>
                ) : (
                  hint && <small>{hint}</small>
                )}
              </section>
            ))}
          </CardContent>
        </Card>
      </div>
    </BenchFrame>
  )
}
