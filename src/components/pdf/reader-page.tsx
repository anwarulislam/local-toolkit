"use client"
import { useEffect, useRef, useState } from "react"
import {
  Camera,
  ChevronUp,
  ChevronDown,
  Minus,
  Plus,
  Maximize2,
  X,
  Search,
} from "lucide-react"
import { BenchFrame } from "../bench-frame"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { useDocument } from "./use-document"
import { PdfInput } from "./pdf-input"
import { ReaderPaper } from "./reader-paper"
import { useVirtualizer } from "@tanstack/react-virtual"
import { pdfTextPages } from "@/core/engines/pdf-render"
import { findPdfText } from "@/core/engines/pdf-reader"
export function PdfReaderPage({ id }: { id: string }) {
  const state = useDocument(id),
    { doc, file } = state,
    [page, setPage] = useState(1),
    [scale, setScale] = useState(1.25),
    [capture, setCapture] = useState(id === "pdf-screenshot"),
    [tip, setTip] = useState(true),
    [query, setQuery] = useState(""),
    [hits, setHits] = useState<ReturnType<typeof findPdfText> | null>(null),
    [message, setMessage] = useState(""),
    [draft, setDraft] = useState("1")
  const scroll = useRef<HTMLDivElement>(null),
    searchJob = useRef(0),
    cache = useRef<Promise<string[]> | null>(null),
    virtual = useVirtualizer({
      count: doc?.numPages ?? 0,
      getScrollElement: () => scroll.current,
      estimateSize: () => 842 * scale + 56,
      overscan: 1,
    })
  function go(n: number) {
    setPage(n)
    virtual.scrollToIndex(n - 1, { align: "start" })
  }
  useEffect(() => {
    virtual.measure()
  }, [scale, doc])
  useEffect(() => {
    setPage(1)
    setScale(1.25)
    setCapture(id === "pdf-screenshot")
    setTip(true)
    setHits(null)
    setQuery("")
    setMessage("")
    cache.current = null
    return () => {
      searchJob.current++
    }
  }, [doc, id])
  useEffect(() => {
    setDraft(String(page))
  }, [page])
  async function search() {
    if (!doc) return
    const job = ++searchJob.current
    try {
      cache.current ??= pdfTextPages(doc)
      const found = findPdfText(await cache.current, query)
      if (job === searchJob.current) setHits(found)
    } catch (e) {
      if (job === searchJob.current) setMessage(String(e))
    }
  }
  return (
    <BenchFrame
      id={id}
      commands={
        file && (
          <>
            <Button
              variant={capture ? "secondary" : "ghost"}
              disabled={!doc}
              aria-pressed={capture}
              onClick={() => {
                setCapture(!capture)
                setTip(true)
              }}
            >
              <Camera />
              Capture
            </Button>
            <Button variant="ghost" onClick={state.close}>
              Close
            </Button>
          </>
        )
      }
      status={
        state.error ||
        message ||
        (doc
          ? `Page ${page} of ${doc.numPages} · ${Math.round(scale * 100)}%` +
            (capture ? " · drag on a page to capture" : "")
          : "Open a PDF")
      }
    >
      {!doc ? (
        <PdfInput
          state={state}
          description="Read, search, and capture pages locally."
        />
      ) : (
        <div className="pdf-reader">
          {capture && tip && (
            <div className="reader-tip">
              Drag a rectangle on the page to capture it.
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label="Dismiss tip"
                onClick={() => setTip(false)}
              >
                <X />
              </Button>
            </div>
          )}
          <div className="reader-toolbar">
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="Zoom out"
              onClick={() => setScale((v) => Math.max(0.25, v - 0.25))}
            >
              <Minus />
            </Button>
            <span>{Math.round(scale * 100)}%</span>
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="Zoom in"
              onClick={() => setScale((v) => Math.min(5, v + 0.25))}
            >
              <Plus />
            </Button>
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="Fit width"
              onClick={async () => {
                if (!doc || !scroll.current) return
                const width = scroll.current.clientWidth - 64
                const p = await doc.getPage(page)
                setScale(
                  Math.max(
                    0.1,
                    Math.min(5, width / p.getViewport({ scale: 1 }).width),
                  ),
                )
              }}
            >
              <Maximize2 />
            </Button>
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="Previous page"
              disabled={page <= 1}
              onClick={() => go(page - 1)}
            >
              <ChevronUp />
            </Button>
            <Input
              aria-label="Page number"
              type="number"
              min={1}
              max={doc.numPages}
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value)
                const v = e.target.valueAsNumber
                if (Number.isInteger(v) && v >= 1 && v <= doc.numPages) go(v)
              }}
              onBlur={() => setDraft(String(page))}
            />
            <span>/ {doc.numPages}</span>
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="Next page"
              disabled={page >= doc.numPages}
              onClick={() => go(page + 1)}
            >
              <ChevronDown />
            </Button>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                void search()
              }}
            >
              <Search size={15} />
              <Input
                aria-label="Search in document"
                placeholder="Search text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  searchJob.current++
                  setHits(null)
                }}
              />
              <Button type="submit" variant="outline" size="sm">
                Find
              </Button>
            </form>
          </div>
          <div className="reader-body">
            <div
              className="reader-scroll"
              ref={scroll}
              onScroll={(e) => {
                if (!e.currentTarget.scrollTop) {
                  setPage(1)
                  return
                }
                const position = e.currentTarget.scrollTop + 32
                const item = virtual.getVirtualItemForOffset(position)
                if (item) setPage(item.index + 1)
              }}
            >
              <div
                style={{
                  height: virtual.getTotalSize(),
                  position: "relative",
                  minWidth: "100%",
                }}
              >
                {virtual.getVirtualItems().map((item) => (
                  <div
                    key={item.key}
                    data-index={item.index}
                    ref={virtual.measureElement}
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      minWidth: "100%",
                      transform: "translateY(" + item.start + "px)",
                      paddingBottom: 32,
                    }}
                  >
                    <ReaderPaper
                      doc={doc}
                      page={item.index + 1}
                      scale={scale}
                      file={file!}
                      capture={capture}
                      setMessage={setMessage}
                    />
                  </div>
                ))}
              </div>
            </div>
            {hits && (
              <aside className="reader-hits" aria-label="Search results">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Close search results"
                  onClick={() => setHits(null)}
                >
                  <X />
                </Button>
                <strong>{hits.reduce((n, v) => n + v.count, 0)} matches</strong>
                {hits.map((h) => (
                  <Button
                    key={h.page}
                    variant="ghost"
                    size="sm"
                    onClick={() => go(h.page)}
                  >
                    Page {h.page} · {h.count}× {h.snippet}
                  </Button>
                ))}
              </aside>
            )}
          </div>
        </div>
      )}
    </BenchFrame>
  )
}
