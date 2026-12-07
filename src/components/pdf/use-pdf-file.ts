"use client"
import { useCallback, useEffect, useState } from "react"
import { pageHandoff } from "@/core/handoff"
import { consumeReopenHint } from "@/core/reopen"
import { rememberFile } from "../use-library"
export function usePdfFile(id: string) {
  const [file, setFile] = useState<File | null>(null),
    [error, setError] = useState(""),
    [hint, setHint] = useState("")
  const load = useCallback(
    (files: File[]) => {
      const f = files[0]
      if (!f) return
      setError("")
      setHint("")
      setFile(f)
      void rememberFile(f, id)
    },
    [id],
  )
  const close = useCallback(() => {
    setFile(null)
    setHint("")
    setError("")
  }, [])
  useEffect(() => {
    const take = () => {
      load(pageHandoff.take(id))
      const h = consumeReopenHint(id)
      if (h) {
        close()
        setHint(h)
      }
    }
    const paste = (e: ClipboardEvent) => {
      if (e.defaultPrevented || document.querySelector('[role="dialog"]'))
        return
      const f = e.clipboardData?.files[0]
      if (f && (f.type === "application/pdf" || /\.pdf$/i.test(f.name))) {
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
  }, [id, load, close])
  return { file, error, setError, hint, load, close }
}
