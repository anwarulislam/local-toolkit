"use client"
import { useEffect, useState } from "react"
import type { PdfDoc } from "@/core/engines/pdf-render"
import { drawPdfPage, capturePage } from "@/core/engines/pdf-reader"
export function useRenderedPage(
  doc: PdfDoc | null,
  page: number,
  scale: number,
) {
  const [state, set] = useState<{
    url: string
    canvas: HTMLCanvasElement | null
    error: string
    doc: PdfDoc | null
    page: number
    scale: number
  }>({ url: "", canvas: null, error: "", doc: null, page: 0, scale: 0 })
  useEffect(() => {
    if (!doc) return
    const ctrl = new AbortController()
    let owned: HTMLCanvasElement | undefined,
      url = ""
    drawPdfPage(doc, page, scale, ctrl.signal)
      .then(async (c) => {
        if (ctrl.signal.aborted) {
          c.width = c.height = 0
          return
        }
        owned = c
        const blob = await capturePage(c)
        if (ctrl.signal.aborted) return
        url = URL.createObjectURL(blob)
        set({ url, canvas: c, error: "", doc, page, scale })
      })
      .catch((e) => {
        if (!ctrl.signal.aborted)
          set({ url: "", canvas: null, error: String(e), doc, page, scale })
      })
    return () => {
      ctrl.abort()
      if (url) URL.revokeObjectURL(url)
      if (owned) owned.width = owned.height = 0
    }
  }, [doc, page, scale])
  return doc &&
    state.doc === doc &&
    state.page === page &&
    state.scale === scale
    ? state
    : null
}
