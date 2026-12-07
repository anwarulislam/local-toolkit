"use client"
import { useState, useRef, useEffect } from "react"
import { ChevronLeft, ChevronRight, Fullscreen } from "lucide-react"
import { useDocument } from "./use-document"
import { useRenderedPage } from "./use-rendered-page"
import { PdfInput } from "./pdf-input"
import { BenchFrame } from "../bench-frame"
import { Button } from "../ui/button"
export function PresentationPage({ id }: { id: string }) {
  const state = useDocument(id),
    { doc } = state,
    [page, setPage] = useState(1),
    [message, setMessage] = useState(""),
    area = useRef<HTMLDivElement>(null),
    view = useRenderedPage(doc, page, 1.5)
  useEffect(() => {
    setPage(1)
    setMessage("")
  }, [doc])
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await area.current?.requestFullscreen()
    } catch {
      setMessage("Fullscreen is unavailable in this browser.")
    }
  }
  useEffect(() => {
    if (!doc) return
    const key = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        document.querySelector("[role=dialog]") ||
        (e.target instanceof Element &&
          e.target.closest("input,textarea,[contenteditable=true]"))
      )
        return
      if (["ArrowRight", "ArrowDown", "PageDown", " "].includes(e.key)) {
        e.preventDefault()
        setPage((p) => Math.min(doc.numPages, p + 1))
      } else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)) {
        e.preventDefault()
        setPage((p) => Math.max(1, p - 1))
      } else if (e.key === "Home") {
        e.preventDefault()
        setPage(1)
      } else if (e.key === "End") {
        e.preventDefault()
        setPage(doc.numPages)
      } else if (e.key.toLowerCase() === "f") {
        e.preventDefault()
        void fullscreen()
      }
    }
    window.addEventListener("keydown", key)
    return () => window.removeEventListener("keydown", key)
  }, [doc])
  return (
    <BenchFrame
      id={id}
      status={
        state.error ||
        view?.error ||
        message ||
        (doc
          ? `Slide ${page} of ${doc.numPages} · ← → to navigate · F for full screen`
          : "Open a PDF")
      }
      commands={
        state.file && (
          <>
            <Button variant="ghost" onClick={state.close}>
              Close
            </Button>
            {doc && (
              <Button onClick={fullscreen}>
                <Fullscreen />
                Full screen
              </Button>
            )}
          </>
        )
      }
    >
      {!doc ? (
        <PdfInput
          state={state}
          title="Drop slides (PDF)"
          description="Present slides full screen and move between them with the keyboard."
        />
      ) : (
        <div ref={area} className="slide-stage">
          {view?.url && <img alt={"Slide " + page} src={view.url} />}
          <div className="slide-nav">
            <Button
              aria-label="Previous slide"
              size="icon-sm"
              variant="ghost"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              <ChevronLeft />
            </Button>
            <b>
              {page} / {doc.numPages}
            </b>
            <Button
              aria-label="Next slide"
              size="icon-sm"
              variant="ghost"
              disabled={page >= doc.numPages}
              onClick={() => setPage(page + 1)}
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
      )}
    </BenchFrame>
  )
}
