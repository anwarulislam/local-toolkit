"use client"
import { useState, useMemo } from "react"
import { useTextJob } from "../editors/use-text-job"
import { runTool, type Options } from "@/core"
import { downloadResult } from "../pdf/use-document"
import { useObjectUrl } from "../use-image-job"
export function useSymbol(id: string, input: string, o: Options) {
  const job = useTextJob(id, input, o),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    svg = useMemo(
      () =>
        job.result
          ? new Blob([String(job.result.value)], { type: "image/svg+xml" })
          : null,
      [job.result],
    ),
    src = useObjectUrl(svg)
  async function save(format: string) {
    setBusy(true)
    setError("")
    try {
      const r = await runTool(id, input, { ...o, format })
      downloadResult(r.value, r.mime, r.filename)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export failed.")
    } finally {
      setBusy(false)
    }
  }
  return { save, busy, src, m: job.result?.metrics, error: job.error || error }
}
