"use client"
import { useEffect, useState } from "react"
import { unzipSync } from "fflate"
import { describeTool, runTool, type Options, type Result } from "@/core"
import { openPdf, type PdfDoc } from "@/core/engines/pdf-render"
import { comparePage } from "@/core/engines/pdf-review"
import { useLocalFiles } from "../use-local-images"
import { useObjectUrl } from "../use-image-job"
import { useRenderedPage } from "./use-rendered-page"
import { FilePicker } from "../file-picker"
import { Button } from "../ui/button"
import { BenchFrame } from "../bench-frame"
import { Inspector, ChoiceRow } from "../inspector"
import { downloadResult } from "./use-document"
import { displayBytes } from "../files/overview"
function Picture({ blob, name }: { blob: Blob; name: string }) {
  const url = useObjectUrl(blob)
  return (
    <figure>
      <img src={url} alt={name} />
      <a download={name} href={url}>
        {name}
      </a>
    </figure>
  )
}
export function PdfReviewPage({ id }: { id: string }) {
  const compare = id === "pdf-compare",
    extract = id === "pdf-images",
    local = useLocalFiles(id, !compare, "application/pdf"),
    files = local.files,
    file = files[0],
    spec = describeTool(id),
    [open, panel] = useState(true),
    [o, set] = useState<Options>(() =>
      Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
    ),
    [busy, work] = useState(false),
    [error, fail] = useState(""),
    [r, finish] = useState<Result>(),
    [images, pictures] = useState<{ name: string; blob: Blob }[]>([]),
    [docs, loaded] = useState<PdfDoc[]>([]),
    [page, P] = useState(1),
    [mode, M] = useState("Side"),
    [blink, tick] = useState(false),
    [diff, marked] = useState<Record<number, { photo: Blob; percent: number }>>(
      {},
    )
  const a = useRenderedPage(
      docs[0] && page <= docs[0].numPages ? docs[0] : null,
      page,
      1,
    ),
    b = useRenderedPage(
      docs[1] && page <= docs[1].numPages ? docs[1] : null,
      page,
      1,
    ),
    out = useObjectUrl(diff[page]?.photo)
  useEffect(() => {
    if (mode === "Blink") {
      const t = setInterval(() => tick((v) => !v), 500)
      return () => clearInterval(t)
    }
  }, [mode])
  useEffect(() => {
    const c = new AbortController(),
      owned: PdfDoc[] = []
    loaded([])
    marked({})
    P(1)
    fail("")
    finish(undefined)
    pictures([])
    work(false)
    if (compare && files.length === 2)
      (async () => {
        for (const f of files) {
          const d = await openPdf(f, c.signal)
          if (c.signal.aborted) {
            await d.loadingTask.destroy()
            return
          }
          owned.push(d)
        }
        loaded([...owned])
        for (let n = 1; n <= Math.max(...owned.map((d) => d.numPages)); n++) {
          const v = await comparePage(owned[0], owned[1], n, c.signal)
          if (c.signal.aborted) return
          marked((old) => ({
            ...old,
            [n]: { photo: v.blob, percent: v.changed },
          }))
        }
      })().catch((e) => {
        if (!c.signal.aborted) fail(String(e))
      })
    if (extract && file) {
      work(true)
      runTool(id, file, {}, { signal: c.signal })
        .then(async (res) => {
          const rows = Object.entries(
            unzipSync(new Uint8Array(await (res.value as Blob).arrayBuffer())),
          ).map(([name, bytes]) => ({
            name,
            blob: new Blob([Uint8Array.from(bytes)], { type: "image/png" }),
          }))
          if (!c.signal.aborted) {
            finish(res)
            pictures(rows)
          }
        })
        .catch((e) => {
          if (!c.signal.aborted) fail(String(e))
        })
        .finally(() => {
          if (!c.signal.aborted) work(false)
        })
    }
    return () => {
      c.abort()
      owned.forEach((d) => void d.loadingTask.destroy())
    }
  }, [files, file, id, compare, extract])
  async function compress() {
    work(true)
    fail("")
    try {
      finish(await runTool(id, file, o))
    } catch (e) {
      fail(String(e))
    } finally {
      work(false)
    }
  }
  const ready = compare ? files.length === 2 : !!file
  return (
    <BenchFrame
      id={id}
      status={
        error ||
        local.error ||
        local.hint ||
        (compare
          ? diff[page]
            ? diff[page].percent.toFixed(2) + "% of pixels differ"
            : "Choose two PDFs to compare."
          : extract && r
            ? images.length + " images extracted"
            : busy
              ? "Processing…"
              : "Ready")
      }
      commands={
        ready && (
          <>
            <Button
              variant="outline"
              disabled={busy && !extract}
              onClick={local.clear}
            >
              {compare ? "New comparison" : "Close"}
            </Button>
            {!compare && !extract && (
              <Button disabled={busy} onClick={compress}>
                Compress
              </Button>
            )}
            {r && (!extract || images.length > 0) && (
              <Button
                onClick={() => downloadResult(r.value, r.mime, r.filename)}
              >
                {extract ? "Download all as ZIP" : "Download PDF"}
              </Button>
            )}
          </>
        )
      }
      inspector={
        ready &&
        !compare &&
        !extract && (
          <Inspector
            spec={{
              ...spec,
              fields:
                o.method === "Optimize structure"
                  ? spec.fields.slice(0, 1)
                  : spec.fields,
            }}
            options={o}
            change={(k, v) => {
              finish(undefined)
              set({ ...o, [k]: v })
            }}
            open={open}
            setOpen={panel}
            name="Compression"
          />
        )
      }
    >
      <div className="tool-stage">
        {!ready ? (
          <FilePicker
            label="Open PDFs"
            multiple={compare}
            title={
              compare
                ? files.length
                  ? "Choose the changed PDF"
                  : "Drop two PDFs"
                : "Drop a PDF"
            }
            description={
              compare
                ? "Compare the original and changed document page by page."
                : "Open a local PDF to begin."
            }
            accept=".pdf"
            onFiles={(f) => {
              if (compare && f.length + files.length > 2)
                fail("Choose exactly two PDFs.")
              else local.add(f)
            }}
          />
        ) : compare ? (
          <>
            <ChoiceRow
              label="View"
              values={["Side", "Overlay", "Blink", "Diff"]}
              value={mode}
              set={M}
            />
            <div className="toolbar">
              {Array.from(
                { length: Math.max(0, ...docs.map((d) => d.numPages)) },
                (_, i) => (
                  <Button
                    variant={page === i + 1 ? "default" : "outline"}
                    key={i}
                    onClick={() => P(i + 1)}
                  >
                    Page {i + 1} ·{" "}
                    {diff[i + 1]
                      ? diff[i + 1].percent
                        ? "changed"
                        : "same"
                      : "…"}
                  </Button>
                ),
              )}
            </div>
            {mode === "Side" ? (
              <div className="grid grid-cols-2 gap-3">
                {[a, b].map((v, i) => (
                  <figure key={i}>
                    <figcaption>{files[i].name}</figcaption>
                    {v?.url && <img src={v.url} alt={"Page " + page} />}
                  </figure>
                ))}
              </div>
            ) : mode === "Diff" ? (
              out && <img alt="Visual differences" src={out} />
            ) : (
              <div className="relative">
                {a?.url && <img src={a.url} alt="Original" />}
                {b?.url && (
                  <img
                    className="absolute inset-0"
                    style={{
                      opacity: mode === "Overlay" ? 0.5 : blink ? 1 : 0,
                    }}
                    src={b.url}
                    alt="Changed"
                  />
                )}
              </div>
            )}
          </>
        ) : extract ? (
          <section className="panel">
            {busy
              ? "Extracting images…"
              : r && !images.length
                ? "No extractable images in this PDF."
                : null}
            <div className="grid grid-cols-2 gap-4">
              {images.map((im) => (
                <Picture key={im.name} {...im} />
              ))}
            </div>
          </section>
        ) : (
          <section className="panel">
            <h2>{file.name}</h2>
            <p>{displayBytes(file.size)}</p>
            <p>
              {o.method === "Optimize structure"
                ? "Compress internal objects while preserving selectable text."
                : "Render each page as a JPEG. Text on rendered pages becomes an image."}
            </p>
            {r && (
              <p>
                {displayBytes(file.size)} →{" "}
                {displayBytes((r.value as Blob).size)} ·{" "}
                {Math.round((1 - (r.value as Blob).size / file.size) * 100)}%
                saved
              </p>
            )}
          </section>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
    </BenchFrame>
  )
}
