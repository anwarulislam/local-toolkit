"use client"
import { useState, useRef } from "react"
import { capturePage, type Region } from "@/core/engines/pdf-reader"
import type { PdfDoc } from "@/core/engines/pdf-render"
import { useRenderedPage } from "./use-rendered-page"
import { downloadResult } from "./use-document"
export function ReaderPaper({
  doc,
  page,
  scale,
  capture,
  file,
  setMessage,
}: {
  doc: PdfDoc
  page: number
  scale: number
  capture: boolean
  file: File
  setMessage: (s: string) => void
}) {
  const view = useRenderedPage(doc, page, scale),
    origin = useRef<{ x: number; y: number } | null>(null),
    [selection, setSelection] = useState<Region | null>(null)
  function point(e: React.PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    return {
      x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)),
      y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)),
    }
  }
  function rect(p: { x: number; y: number }) {
    const a = origin.current!
    return {
      x: Math.min(a.x, p.x),
      y: Math.min(a.y, p.y),
      w: Math.abs(a.x - p.x),
      h: Math.abs(a.y - p.y),
    }
  }
  if (view?.error) return <p role="alert">{view.error}</p>
  if (!view?.canvas)
    return (
      <div className="reader-placeholder" style={{ height: 842 * scale }}>
        Rendering page…
      </div>
    )
  return (
    <>
      {" "}
      <div
        className="reader-paper"
        style={{
          width: view.canvas.width,
          height: view.canvas.height,
          cursor: capture ? "crosshair" : "auto",
          touchAction: capture ? "none" : "auto",
        }}
        onPointerDown={(e) => {
          if (!capture || e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          origin.current = point(e)
          setSelection(rect(origin.current))
        }}
        onPointerMove={(e) => {
          if (origin.current) setSelection(rect(point(e)))
        }}
        onPointerCancel={() => {
          origin.current = null
          setSelection(null)
        }}
        onPointerUp={async (e) => {
          if (!origin.current || !view.canvas) return
          const region = rect(point(e))
          origin.current = null
          setSelection(null)
          if (
            region.w * view.canvas.width < 2 ||
            region.h * view.canvas.height < 2
          )
            return
          try {
            const blob = await capturePage(view.canvas, region)
            downloadResult(
              blob,
              blob.type,
              file!.name.replace(/\.pdf$/i, "") + "-p" + page + "-capture.png",
            )
          } catch (err) {
            setMessage(String(err))
          }
        }}
      >
        <img draggable={false} alt={"Page " + page} src={view.url} />
        {selection && (
          <span
            className="capture-outline"
            style={{
              left: selection.x * 100 + "%",
              top: selection.y * 100 + "%",
              width: selection.w * 100 + "%",
              height: selection.h * 100 + "%",
            }}
          />
        )}
      </div>
      <div className="reader-page-label">{page}</div>
    </>
  )
}
