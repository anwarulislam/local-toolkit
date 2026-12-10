"use client"
import { useState, useEffect, useCallback } from "react"
import { pageHandoff } from "@/core/handoff"
import { consumeReopenHint } from "@/core/reopen"
import { rememberFile } from "./use-library"
import type { Options, Result } from "@/core/types"

export function useObjectUrl(blob?: Blob | null) {
  const [pair, setPair] = useState<{ blob: Blob; url: string } | null>(null)
  useEffect(() => {
    if (!blob) {
      setPair(null)
      return
    }
    const url = URL.createObjectURL(blob)
    setPair({ blob, url })
    return () => URL.revokeObjectURL(url)
  }, [blob])
  return pair && pair.blob === blob ? pair.url : ""
}
export function useImageJob(id: string, options: Options, allowBlank = false) {
  const [file, setFile] = useState<File | null>(null),
    [hint, setHint] = useState("")
  const [reply, setReply] = useState<{
    file: File | null
    options: Options
    result?: Result
    error?: string
  } | null>(null)
  const load = useCallback(
    (list: File[]) => {
      const f = list[0]
      if (!f) return
      setHint("")
      setFile(f)
      setReply(null)
      void rememberFile(f, id)
    },
    [id],
  )
  useEffect(() => {
    const take = () => {
      load(pageHandoff.take(id))
      const name = consumeReopenHint(id)
      if (name) {
        setFile(null)
        setReply(null)
        setHint(name)
      }
    }
    const paste = (e: ClipboardEvent) => {
      if (
        e.defaultPrevented ||
        document.querySelector('[role="dialog"]') ||
        (e.target instanceof Element &&
          e.target.closest("input,textarea,[contenteditable=true]"))
      )
        return
      const f = e.clipboardData?.files[0]
      if (f?.type.startsWith("image/")) {
        e.preventDefault()
        load([f])
      }
    }
    const frame = requestAnimationFrame(take)
    window.addEventListener("local-toolkit-open-files", take)
    document.addEventListener("paste", paste)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("local-toolkit-open-files", take)
      document.removeEventListener("paste", paste)
    }
  }, [id, load])
  useEffect(() => {
    if (!file && !allowBlank) return
    let worker: Worker | undefined,
      active = true
    const timer = setTimeout(() => {
      try {
        worker = new Worker(new URL("../core/worker.ts", import.meta.url))
        worker.onmessage = ({ data }) => {
          if (active)
            setReply({
              file,
              options,
              ...(data.ok ? { result: data.result } : { error: data.error }),
            })
          worker?.terminate()
        }
        worker.onerror = () => {
          if (active)
            setReply({
              file,
              options,
              error: "The image could not be processed.",
            })
          worker?.terminate()
        }
        worker.postMessage({ id, input: file ?? "", options })
      } catch (e) {
        if (active) setReply({ file, options, error: String(e) })
      }
    }, 75)
    return () => {
      active = false
      clearTimeout(timer)
      worker?.terminate()
    }
  }, [file, id, options, allowBlank])
  const current = reply?.file === file && reply?.options === options
  const source = useObjectUrl(file),
    output = useObjectUrl(
      reply?.file === file && reply?.result?.value instanceof Blob
        ? reply.result.value
        : null,
    )
  return {
    file,
    load,
    hint,
    source,
    output,
    result: current ? reply?.result : undefined,
    error: current ? reply?.error : "",
    busy: (!!file || allowBlank) && !current,
    clear: () => {
      setFile(null)
      setReply(null)
      setHint("")
    },
  }
}
