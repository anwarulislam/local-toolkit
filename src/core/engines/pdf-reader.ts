import { openPdf, type PdfDoc } from "./pdf-render"
import type { Engine } from "../types"
export type Region = { x: number; y: number; w: number; h: number }
export async function drawPdfPage(
  doc: PdfDoc,
  n: number,
  scale: number,
  signal?: AbortSignal,
) {
  signal?.throwIfAborted()
  const page = await doc.getPage(n),
    view = page.getViewport({ scale }),
    canvas = document.createElement("canvas")
  try {
    signal?.throwIfAborted()
    if (
      view.width * view.height > 48e6 ||
      Math.max(view.width, view.height) > 16384
    )
      throw new Error("Choose a smaller zoom for this page.")
    canvas.width = Math.max(1, Math.round(view.width))
    canvas.height = Math.max(1, Math.round(view.height))
    const task = page.render({ canvas, viewport: view, background: "white" }),
      abort = () => task.cancel()
    signal?.addEventListener("abort", abort, { once: true })
    try {
      await task.promise
    } finally {
      signal?.removeEventListener("abort", abort)
    }
    return canvas
  } finally {
    page.cleanup()
  }
}
export async function capturePage(canvas: HTMLCanvasElement, region?: Region) {
  let dest = canvas
  if (region) {
    const x = Math.floor(region.x * canvas.width),
      y = Math.floor(region.y * canvas.height),
      w = Math.min(
        canvas.width - x,
        Math.max(1, Math.round(region.w * canvas.width)),
      ),
      h = Math.min(
        canvas.height - y,
        Math.max(1, Math.round(region.h * canvas.height)),
      )
    if (x < 0 || y < 0 || w <= 0 || h <= 0)
      throw new Error("The selection is outside the page.")
    dest = document.createElement("canvas")
    dest.width = w
    dest.height = h
    const ctx = dest.getContext("2d")
    if (!ctx) throw new Error("Cannot capture this page.")
    ctx.drawImage(canvas, x, y, w, h, 0, 0, w, h)
  }
  try {
    return await new Promise<Blob>((resolve, reject) =>
      dest.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Cannot export PNG."))),
        "image/png",
      ),
    )
  } finally {
    if (dest !== canvas) dest.width = dest.height = 0
  }
}
export function findPdfText(pages: string[], query: string) {
  const needle = query.trim().toLowerCase()
  if (!needle) return []
  return pages.flatMap((s, i) => {
    const text = s.toLowerCase(),
      first = text.indexOf(needle)
    if (first < 0) return []
    let count = 0
    for (let at = first; at >= 0; at = text.indexOf(needle, at + needle.length))
      count++
    return [
      {
        page: i + 1,
        count,
        snippet:
          "…" +
          s.slice(Math.max(0, first - 32), first + needle.length + 32) +
          "…",
      },
    ]
  })
}
export const runPdfReader: Engine = async (input, o, id, context) => {
  const file = input as File,
    doc = await openPdf(file, context?.signal)
  try {
    const n = Number(o.page),
      canvas = await drawPdfPage(doc, n, Number(o.scale) / 100, context?.signal)
    try {
      const region =
        id === "pdf-screenshot"
          ? {
              x: Number(o.left) / 100,
              y: Number(o.top) / 100,
              w: Number(o.width) / 100,
              h: Number(o.height) / 100,
            }
          : undefined
      const blob = await capturePage(canvas, region)
      return {
        value: blob,
        mime: blob.type,
        filename:
          (file.name?.replace(/\.pdf$/i, "") || "document") +
          "-p" +
          n +
          (region ? "-capture" : "") +
          ".png",
        metrics: { Pages: doc.numPages, Page: n },
      }
    } finally {
      canvas.width = canvas.height = 0
    }
  } finally {
    await doc.loadingTask.destroy()
  }
}
