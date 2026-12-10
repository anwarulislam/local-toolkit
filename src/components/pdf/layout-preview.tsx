"use client"
import { useEffect, useState } from "react"
import { openPdf, type PdfDoc } from "@/core/engines/pdf-render"
import { useRenderedPage } from "./use-rendered-page"
import { Button } from "../ui/button"
import { Card } from "../ui/card"
export function PageThumbnail({ doc, i }: { doc: PdfDoc; i: number }) {
  const [scale, setScale] = useState<number | null>(null)
  useEffect(() => {
    let active = true
    doc
      .getPage(i)
      .then((p) => {
        const v = p.getViewport({ scale: 1 })
        if (active) setScale(Math.min(1, 260 / Math.max(v.width, v.height)))
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [doc, i])
  const view = useRenderedPage(scale ? doc : null, i, scale || 1)
  return (
    <figure>
      {view?.url ? (
        <img src={view.url} alt={"Preview of page " + i} />
      ) : (
        <span>{view?.error || "Rendering…"}</span>
      )}
      <figcaption>{i}</figcaption>
    </figure>
  )
}
export function LayoutPreview({ blob }: { blob: Blob | undefined }) {
  const [open, setOpen] = useState<{ blob: Blob; doc: PdfDoc } | null>(null),
    [limit, setLimit] = useState(12),
    [error, setError] = useState("")
  useEffect(() => {
    setLimit(12)
    setError("")
    if (!blob) return
    const controller = new AbortController()
    let owned: PdfDoc | undefined
    openPdf(blob, controller.signal)
      .then((d) => {
        if (controller.signal.aborted) {
          void d.loadingTask.destroy()
          return
        }
        owned = d
        setOpen({ doc: d, blob })
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(String(e))
      })
    return () => {
      controller.abort()
      if (owned) void owned.loadingTask.destroy()
    }
  }, [blob])
  const doc = blob && open?.blob === blob ? open.doc : null
  return (
    <Card className="layout-preview">
      <header>
        Preview <small>{doc ? doc.numPages + " pages" : ""}</small>
      </header>
      {error ? (
        <p role="alert">{error}</p>
      ) : doc ? (
        <>
          <div>
            {Array.from({ length: Math.min(doc.numPages, limit) }, (_, i) => (
              <PageThumbnail key={i} doc={doc} i={i + 1} />
            ))}
          </div>
          {limit < doc.numPages && (
            <Button variant="outline" onClick={() => setLimit((l) => l + 12)}>
              Show more pages
            </Button>
          )}
        </>
      ) : (
        <p>Rendering…</p>
      )}
    </Card>
  )
}
