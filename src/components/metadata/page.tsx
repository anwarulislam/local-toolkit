"use client"
import { useState, useEffect, useRef } from "react"
import { runTool } from "@/core"
import { metaIds } from "@/core/engines/image-meta-specs"
import { cleanPhoto, type MetaReport } from "@/core/engines/image-meta"
import { BenchFrame } from "../bench-frame"
import { FilePicker } from "../file-picker"
import { Button } from "../ui/button"
import { Card } from "../ui/card"
import { useLocalImages } from "../use-local-images"
import { useObjectUrl } from "../use-image-job"
import { downloadResult } from "../pdf/use-document"
import { ReportCard } from "../diagnostics/report"
const fmt = (v: number) =>
  v < 1024
    ? v + " B"
    : v < 1024 ** 2
      ? (v / 1024).toFixed(1) + " KB"
      : (v / 1024 ** 2).toFixed(1) + " MB"
function Thumb({ file }: { file: File }) {
  const u = useObjectUrl(file)
  return u ? (
    <img src={u} alt={file.name} className="size-14 rounded object-contain" />
  ) : null
}
type Row = Awaited<ReturnType<typeof cleanPhoto>>
export function MetaPage({ id }: { id: string }) {
  const single = metaIds.indexOf(id) < 2,
    l = useLocalImages(id, single),
    file = l.files[0],
    url = useObjectUrl(single ? file : null),
    [data, D] = useState<{ files: File[]; r: Row[] } | null>(null),
    [err, E] = useState(""),
    [open, O] = useState(false),
    [dimensions, S] = useState([0, 0]),
    last = useRef(0),
    rows = data?.files === l.files ? data.r : [],
    r = rows[0],
    report = r?.report
  useEffect(() => {
    let alive = true
    last.current++
    E("")
    O(false)
    S([0, 0])
    if (l.files.length)
      void (async () => {
        const rs: Row[] = []
        for (const f of l.files) {
          rs.push(await cleanPhoto(f))
          if (!alive) return
        }
        D({ files: l.files, r: rs })
      })().catch((e) => {
        if (alive) E(e instanceof Error ? e.message : "Could not read image.")
      })
    return () => {
      alive = false
    }
  }, [l.files])
  async function save() {
    if (!r) return
    const token = last.current
    try {
      if (rows.length === 1) downloadResult(r.value, r.mime, r.filename)
      else {
        const batch = await runTool(id, l.files)
        if (token === last.current)
          downloadResult(batch.value, batch.mime, batch.filename)
      }
    } catch (e) {
      E(String(e))
    }
  }
  const options = report ? Object.keys(report.technical).length : 0,
    removed = rows.reduce((s, v) => s + v.removed, 0),
    dims = dimensions[0]
      ? dimensions
      : [report?.width || 0, report?.height || 0]
  return (
    <BenchFrame
      id={id}
      status={
        err ||
        l.error ||
        l.hint ||
        (file
          ? rows.length
            ? single
              ? report!.total + " metadata fields"
              : rows.length +
                " cleaned · " +
                fmt(removed) +
                " of metadata removed"
            : "Reading photo metadata…"
          : "Ready")
      }
      commands={
        file && (
          <>
            <Button variant="outline" size="sm" onClick={l.clear}>
              {single ? "Close" : "Clear"}
            </Button>
            <Button size="sm" disabled={!r} onClick={() => void save()}>
              {single ? "Remove metadata & download" : "Download"}
            </Button>
          </>
        )
      }
    >
      {!file ? (
        <FilePicker
          label="Open photos"
          image
          multiple={!single}
          title={single ? "Drop a photo" : "Drop photos to clean"}
          description={
            single
              ? "Inspect camera settings, dates, software and location."
              : "Remove EXIF, GPS and editing data from your photos."
          }
          accept="image/*"
          onFiles={l.add}
        />
      ) : (
        <div className="mx-auto grid max-w-5xl gap-4 p-4">
          {(err || l.error) && <p role="alert">{err || l.error}</p>}
          {single ? (
            <>
              <div className="grid items-start gap-4 sm:grid-cols-[minmax(7rem,0.7fr)_2fr]">
                {url && (
                  <img
                    src={url}
                    alt={file.name}
                    onLoad={(e) =>
                      S([
                        e.currentTarget.naturalWidth,
                        e.currentTarget.naturalHeight,
                      ])
                    }
                    className="max-h-48 w-full rounded object-contain"
                  />
                )}
                <div className="grid grid-cols-2 gap-3">
                  <Card className="gap-1 p-3">
                    <small>Dimensions</small>
                    <b>{dims[0] ? dims.join(" × ") : "–"}</b>
                    {dims[0] > 0 && (
                      <small>{((dims[0] * dims[1]) / 1e6).toFixed(1)} MP</small>
                    )}
                  </Card>
                  <Card className="gap-1 p-3">
                    <small>File</small>
                    <b>{fmt(file.size)}</b>
                    <small>{file.type}</small>
                  </Card>
                </div>
              </div>
              {report && (
                <MetadataDetails
                  r={report}
                  count={options}
                  open={open}
                  toggle={() => O(!open)}
                />
              )}
            </>
          ) : (
            <>
              <div className="grid gap-2">
                {l.files.map((f, i) => (
                  <Card key={i} className="flex-row items-center gap-3 p-3">
                    <Thumb file={f} />
                    <div>
                      <b>{f.name}</b>
                      <p>
                        {rows[i]
                          ? rows[i].removed
                            ? fmt(rows[i].removed) + " of metadata removed"
                            : rows[i].lossless
                              ? "No removable metadata found"
                              : "Re-encoded as PNG"
                          : "Reading…"}
                      </p>
                    </div>
                  </Card>
                ))}
              </div>
              <p>
                JPEG, PNG and WebP keep their compressed image data and
                orientation. Other supported images are decoded and saved as
                PNG. Embedded profiles and author information are removed.
              </p>
            </>
          )}
        </div>
      )}
    </BenchFrame>
  )
}
function MetadataDetails({
  r,
  count,
  open,
  toggle,
}: {
  r: MetaReport
  count: number
  open: boolean
  toggle: () => void
}) {
  return (
    <>
      {!Object.keys(r.groups).some((v) => v !== "Image") && (
        <Card className="gap-1 p-4">
          <h2>No personal metadata found</h2>
          <p>
            No recognized camera, location, date, software or author tags were
            found in this image.
          </p>
        </Card>
      )}
      <div className="grid items-start gap-3 md:grid-cols-2">
        {Object.entries(r.groups).map(([k, rows]) => (
          <ReportCard key={k} name={k} rows={rows} />
        ))}
      </div>
      {count > 0 && (
        <>
          <Button
            className="w-fit"
            variant="outline"
            aria-expanded={open}
            onClick={toggle}
          >
            Technical fields ({count})
          </Button>
          {open && <ReportCard name="Technical fields" rows={r.technical} />}
        </>
      )}
    </>
  )
}
