"use client"
import { useEffect, useState } from "react"
import type { Options, Result } from "@/core/types"
// Only expose results produced from the currently displayed source and settings.
export function useToolPreview(
  id: string,
  input: string | Blob | Blob[] | null,
  options: Options,
) {
  const [reply, set] = useState<{
    id: string
    input: typeof input
    options: Options
    result?: Result
    error?: string
  }>()
  useEffect(() => {
    if (input === null) return
    let worker: Worker | undefined
    const timer = setTimeout(() => {
      worker = new Worker(new URL("../core/worker.ts", import.meta.url))
      worker.onmessage = ({ data }) => {
        if (data.item) return
        set({
          id,
          input,
          options,
          ...(data.ok ? { result: data.result } : { error: data.error }),
        })
        worker?.terminate()
      }
      worker.onerror = () => {
        set({ id, input, options, error: "Preview could not be rendered." })
        worker?.terminate()
      }
      worker.postMessage({ id, input, options })
    }, 85)
    return () => {
      clearTimeout(timer)
      worker?.terminate()
    }
  }, [id, input, options])
  return reply?.id === id && reply.input === input && reply.options === options
    ? reply
    : undefined
}
