"use client"
import { useState, useEffect } from "react"
import { openPdf, type PdfDoc } from "@/core/engines/pdf-render"
import { usePdfFile } from "./use-pdf-file"
export function useDocument(id: string) {
  const state = usePdfFile(id),
    { file, setError } = state,
    [loaded, setLoaded] = useState<{ file: File; doc: PdfDoc } | null>(null)
  const doc = loaded?.file === file ? loaded.doc : null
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
        setLoaded({ file, doc: d })
      })
      .catch((e) => {
        if (!ctrl.signal.aborted)
          setError(e instanceof Error ? e.message : "Could not open the PDF.")
      })
    return () => {
      ctrl.abort()
      if (opened) void opened.loadingTask.destroy()
    }
  }, [file, setError])
  return { ...state, doc }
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
