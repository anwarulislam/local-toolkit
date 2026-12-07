"use client"
import { useEffect, useState } from "react"
import type { Options, Result } from "@/core/types"
export function useTextJob(id: string, input: string, options: Options) {
  const [state, set] = useState<{
    id?: string
    input?: string
    options?: Options
    result?: Result
    error?: string
  }>({})
  useEffect(() => {
    let worker: Worker | undefined
    const timer = setTimeout(() => {
      try {
        worker = new Worker(new URL("../../core/worker.ts", import.meta.url))
        worker.onmessage = ({ data }) => {
          set({
            id,
            input,
            options,
            ...(data.ok ? { result: data.result } : { error: data.error }),
          })
          worker?.terminate()
        }
        worker.onerror = () => {
          set({ id, input, options, error: "Could not process the input." })
          worker?.terminate()
        }
        worker.postMessage({ id, input, options })
      } catch (e) {
        set({
          id,
          input,
          options,
          error: e instanceof Error ? e.message : "Could not start processing.",
        })
      }
    }, 65)
    return () => {
      clearTimeout(timer)
      worker?.terminate()
    }
  }, [id, input, options])
  return state.id === id && state.input === input && state.options === options
    ? state
    : ({} as { result?: Result; error?: string })
}
