"use client"
import { useEffect, useState } from "react"
import { inspectAgent, localHints } from "@/core/engines/diagnostics"
import { BenchFrame } from "../bench-frame"
import { ReportCard } from "./report"
import { Button } from "../ui/button"
import { Card } from "../ui/card"
import { ToolInput } from "../editors/tool-form"
export function AgentPage() {
  const [ua, U] = useState(""),
    [initial, I] = useState(""),
    [h, H] = useState<Record<string, string>>({})
  useEffect(() => {
    I(navigator.userAgent)
    U(navigator.userAgent)
    void localHints()
      .then(H)
      .catch(() => {})
  }, [])
  const report = inspectAgent(ua)
  return (
    <BenchFrame
      id="user-agent"
      status={report.Browser || "Enter a User-Agent string"}
    >
      <div className="mx-auto grid max-w-5xl content-start gap-4 p-5">
        <div>
          <ToolInput multi label="User-Agent string" value={ua} change={U} />
          <Button size="sm" variant="outline" onClick={() => U(initial)}>
            Use this browser’s User-Agent
          </Button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {Object.entries(report).map(([key, val]) => (
            <Card className="gap-1 p-4" key={key}>
              <span className="text-muted-foreground">{key}</span>
              <b>{val}</b>
            </Card>
          ))}
        </div>
        {report["Device type"] === "Bot" && (
          <p>This looks like a bot or crawler.</p>
        )}
        {initial && ua === initial && Object.keys(h).length > 0 && (
          <ReportCard name="Client hints from this browser" rows={h} />
        )}
        <small>
          Browsers can omit or change these values. Treat them as hints.
        </small>
      </div>
    </BenchFrame>
  )
}
