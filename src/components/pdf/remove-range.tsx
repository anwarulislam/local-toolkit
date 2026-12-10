"use client"
import { useState, useRef } from "react"
import { runTool } from "@/core"
import { pageList } from "@/core/engines/pdf-pages"
import { BenchFrame } from "../bench-frame"
import { useDocument, downloadResult } from "./use-document"
import { PdfInput } from "./pdf-input"
import { PageThumbnail } from "./layout-preview"
import { ChoiceRow } from "../inspector"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
export function RemoveRange({ id }: { id: string }) {
  const local = useDocument(id),
    doc = local.doc,
    [mode, M] = useState("Remove"),
    [pages, P] = useState(""),
    [size, N] = useState(1),
    [err, E] = useState(""),
    [busy, B] = useState(false),
    anchor = useRef(0)
  let selected: number[] = [],
    problem = ""
  if (doc && pages.trim())
    try {
      selected = pageList(pages, doc.numPages)
    } catch (e) {
      problem = String(e)
    }
  const grouped = mode === "Each" || mode === "Every N"
  async function save() {
    if (!local.file) return
    B(true)
    E("")
    try {
      const r = await runTool(id, local.file, { mode, pages, size })
      downloadResult(r.value, r.mime, r.filename)
    } catch (e) {
      E(String(e))
    } finally {
      B(false)
    }
  }
  return (
    <BenchFrame
      id={id}
      status={
        err ||
        problem ||
        (doc
          ? doc.numPages + " pages · " + selected.length + " chosen"
          : "Open a PDF")
      }
      commands={
        local.file && (
          <>
            <Button
              variant="outline"
              onClick={() => {
                local.close()
                P("")
                E("")
              }}
            >
              Close
            </Button>
            <Button
              disabled={
                busy ||
                !!problem ||
                (!grouped &&
                  (!selected.length ||
                    (mode === "Remove" &&
                      new Set(selected).size === doc?.numPages)))
              }
              onClick={save}
            >
              {mode === "Remove"
                ? "Remove " + selected.length + " pages"
                : "Export pages"}
            </Button>
          </>
        )
      }
    >
      {!doc ? (
        <PdfInput
          state={local}
          description="Choose pages to remove or split into separate documents."
        />
      ) : (
        <div className="tool-stage">
          <ChoiceRow
            label="Split mode"
            values={["Pick", "Remove", "Ranges", "Each", "Every N"]}
            value={mode}
            set={M}
          />
          {mode === "Every N" ? (
            <label>
              Pages per group
              <Input
                type="number"
                min={1}
                max={5000}
                value={size}
                onChange={(e) => N(+e.target.value)}
              />
            </label>
          ) : (
            !grouped && (
              <>
                <label>
                  Or type pages
                  <Input
                    value={pages}
                    onChange={(e) => P(e.target.value)}
                    placeholder="2-4, 9"
                  />
                </label>
                <div className="toolbar">
                  {["All", "None", "Odd", "Even"].map((v) => (
                    <Button
                      variant="outline"
                      key={v}
                      onClick={() => P(v === "None" ? "" : v.toLowerCase())}
                    >
                      {v}
                    </Button>
                  ))}
                </div>
              </>
            )
          )}
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {Array.from({ length: doc.numPages }, (_, i) => (
              <button
                key={i}
                aria-label={"Page " + (i + 1)}
                aria-pressed={selected.includes(i)}
                className={
                  "rounded-md border p-2 " +
                  (selected.includes(i) ? "ring-2 ring-primary" : "")
                }
                onClick={(e) => {
                  const vals = new Set(selected)
                  if (e.shiftKey)
                    for (
                      let j = Math.min(anchor.current, i);
                      j <= Math.max(anchor.current, i);
                      j++
                    )
                      vals.add(j)
                  else if (vals.has(i)) vals.delete(i)
                  else vals.add(i)
                  anchor.current = i
                  P(
                    [...vals]
                      .sort((a, b) => a - b)
                      .map((n) => n + 1)
                      .join(","),
                  )
                }}
              >
                <PageThumbnail doc={doc} i={i + 1} />
              </button>
            ))}
          </div>
          {(err || problem) && <p role="alert">{err || problem}</p>}
        </div>
      )}
    </BenchFrame>
  )
}
