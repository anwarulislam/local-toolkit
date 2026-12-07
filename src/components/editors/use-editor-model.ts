"use client"
import { useState } from "react"
import { describeTool } from "@/core/manifest"
import type { Options, Option } from "@/core/types"
import { useTextJob } from "./use-text-job"
export function useEditorModel(id: string) {
  const spec = describeTool(id),
    [source, change] = useState(spec.example || ""),
    [o, set] = useState<Options>(() =>
      Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
    ),
    job = useTextJob(id, source, o)
  return {
    source,
    change,
    o,
    set,
    update: (key: string, value: Option) =>
      set((p) => ({ ...p, [key]: value })),
    job,
    status: job.error || String(job.result?.metrics?.status || "Ready"),
  }
}
