"use client"
import { useState } from "react"
import { BenchFrame } from "../bench-frame"
import { Card } from "../ui/card"
import { Button } from "../ui/button"
import { CopyButton } from "../copy-button"
import { CleanCheck } from "./cleaner-page"
import { Segments } from "./codec-workspace"
import { Amount } from "../codes/controls"
import { useTextJob } from "./use-text-job"
const limits: Record<string, number> = {
  Paragraphs: 50,
  Sentences: 200,
  Words: 1000,
}
export function LoremPage() {
  const [o, O] = useState({
      mode: "Paragraphs",
      count: 3,
      start: true,
      html: false,
      seed: 0,
    }),
    job = useTextJob("lorem-ipsum", "", o),
    out = String(job.result?.value || "")
  return (
    <BenchFrame
      id="lorem-ipsum"
      status={job.error || String(job.result?.metrics?.status || "Ready")}
    >
      <div className="worksheet-layout">
        <Card className="audio-card">
          <Segments
            caption
            label="Generate"
            value={o.mode}
            choices={Object.keys(limits)}
            change={(mode) =>
              O((p) => ({ ...p, mode, count: Math.min(p.count, limits[mode]) }))
            }
          />
          <Amount
            label="How many"
            min={1}
            max={limits[o.mode]}
            value={o.count}
            change={(count) => O((p) => ({ ...p, count }))}
          />
          <CleanCheck
            label="Start with “Lorem ipsum…”"
            v={o.start}
            set={(start) => O((p) => ({ ...p, start }))}
          />
          <CleanCheck
            label="Wrap in <p> tags"
            v={o.html}
            set={(html) => O((p) => ({ ...p, html }))}
          />
          <Button
            variant="outline"
            onClick={() =>
              O((p) => ({
                ...p,
                seed: crypto.getRandomValues(new Uint32Array(1))[0] >>> 1,
              }))
            }
          >
            Shuffle
          </Button>
        </Card>
        <Card className="audio-card">
          <CopyButton label="Copy" text={out} />
          <div className="whitespace-pre-wrap" aria-label="Generated text">
            {out}
          </div>
        </Card>
      </div>
    </BenchFrame>
  )
}
