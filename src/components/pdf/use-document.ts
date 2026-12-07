"use client"
import { useCallback, useEffect, useState } from "react"
import { pageHandoff } from "@/core/handoff"
import { consumeReopenHint } from "@/core/reopen"
import { rememberFile } from "../use-library"
import { openPdf, type PdfDoc } from "@/core/engines/pdf-render"
export function useDocument(id: string) {
  const [file, setFile] = useState<File | null>(null),
    [doc, setDoc] = useState<PdfDoc | null>(null),
    [error, setError] = useState(""),
    [hint, setHint] = useState("")
  const load = useCallback(
    (files: File[]) => {
      const f = files[0]
      if (!f) return
      setError("")
      setDoc(null)
      setHint("")
      setFile(f)
      void rememberFile(f, id)
    },
    [id],
  )
  const close = useCallback(() => {
    setFile(null)
    setDoc(null)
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
  useEffect(() => {
    if (!file) return
    const ctrl = new AbortController()
    let opened: PdfDoc | undefined
    openPdf(file, ctrl.signal)
      .then((d) => {
        if (ctrl.signal.aborted) {
          void d.loadingTask.destroy()
          return
        }
        opened = d
        setDoc(d)
      })
      .catch((e) => {
        if (!ctrl.signal.aborted)
          setError(e instanceof Error ? e.message : "Could not open the PDF.")
      })
    return () => {
      ctrl.abort()
      if (opened) void opened.loadingTask.destroy()
    }
  }, [file])
  return { file, doc, error, hint, load, close }
}
export function downloadResult(
  value: Blob | string,
  mime: string,
  filename: string,
) {
  const url = URL.createObjectURL(
      value instanceof Blob ? value : new Blob([value], { type: mime }),
    ),
    a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
