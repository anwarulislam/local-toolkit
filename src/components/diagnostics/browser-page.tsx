"use client"
import { useEffect, useState } from "react"
import { browserReport, type BrowserSections } from "@/core/engines/diagnostics"
import { BenchFrame } from "../bench-frame"
import { ReportCard } from "./report"
import { CopyButton } from "../copy-button"
export function BrowserPage() {
  const [data, D] = useState<BrowserSections>({}),
    [err, E] = useState("")
  useEffect(() => {
    let alive = true
    void browserReport()
      .then((d) => {
        if (alive) D(d)
      })
      .catch((e) => {
        if (alive) E(String(e))
      })
    const resize = () =>
      D((d) =>
        d.Screen
          ? {
              ...d,
              Screen: { ...d.Screen, Window: innerWidth + " × " + innerHeight },
            }
          : d,
      )
    window.addEventListener("resize", resize)
    return () => {
      alive = false
      window.removeEventListener("resize", resize)
    }
  }, [])
  return (
    <BenchFrame
      id="browser-info"
      status={
        err ||
        (data.Features
          ? Object.values(data.Features).filter((v) => v === "Yes").length +
            "/" +
            Object.keys(data.Features).length +
            " features supported"
          : "Reading browser info…")
      }
    >
      <div className="mx-auto grid max-w-5xl gap-4 p-5">
        <div className="flex items-center justify-between">
          <p>Read directly from this browser. Nothing is sent anywhere.</p>
          <CopyButton
            label="Copy report"
            text={Object.values(data)
              .flatMap((s) => Object.entries(s).map(([k, v]) => k + ": " + v))
              .join("\n")}
          />
        </div>
        <div className="grid items-start gap-4 lg:grid-cols-2">
          {Object.entries(data).map(([name, rows]) => (
            <ReportCard key={name} name={name} rows={rows} />
          ))}
        </div>
      </div>
    </BenchFrame>
  )
}
