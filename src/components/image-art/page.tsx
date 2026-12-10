"use client"
import { useRef, useState, useMemo } from "react"
import { describeTool, runTool, type Options } from "@/core"
import { sizes } from "@/core/engines/image-art-specs"
import { BenchFrame } from "../bench-frame"
import { Button } from "../ui/button"
import { FilePicker } from "../file-picker"
import { Inspector } from "../inspector"
import { useLocalImages } from "../use-local-images"
import { useToolPreview } from "../use-tool-preview"
import { useObjectUrl } from "../use-image-job"
import { CopyButton } from "../copy-button"
import { MenuSelect } from "../menu-select"
import { downloadResult } from "../pdf/use-document"
export function ImageArtPage({ id }: { id: string }) {
  const blank = id === "placeholder-image",
    batch = id === "image-watermark",
    ascii = id === "image-to-ascii",
    spec = describeTool(id),
    local = useLocalImages(id, !batch),
    [o, set] = useState<Options>(() =>
      Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
    ),
    [open, panel] = useState(true),
    [busy, work] = useState(false),
    [error, fail] = useState(""),
    add = useRef<HTMLInputElement>(null),
    file = local.files[0],
    input = useMemo(
      () => (blank ? "" : !file ? null : batch ? [file] : file),
      [blank, file, batch],
    ),
    job = useToolPreview(id, input, o),
    r = job?.result,
    url = useObjectUrl(r?.value instanceof Blob ? r.value : null),
    active = !!file || blank
  const hidden =
    o.style === "Meme"
      ? ["caption", "position", "barColor"]
      : o.style === "Caption bar"
        ? ["top", "bottom", "outline", "outlineColor"]
        : []
  async function exportAs(format: string, copy = false) {
    work(true)
    fail("")
    try {
      const result = await runTool(id, batch ? local.files : file || "", {
        ...o,
        format,
      })
      if (copy) {
        const blob = result.value as Blob
        const svg = await blob.text()
        await navigator.clipboard.writeText(
          format === "SVG"
            ? svg
            : "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg),
        )
      } else downloadResult(result.value, result.mime, result.filename)
    } catch (e) {
      fail(String(e))
    } finally {
      work(false)
    }
  }
  async function copyUri() {
    try {
      const result = await runTool(id, "", { ...o, format: "SVG" })
      await navigator.clipboard.writeText(
        "data:image/svg+xml;charset=utf-8," +
          encodeURIComponent(await (result.value as Blob).text()),
      )
    } catch (e) {
      fail(String(e))
    }
  }
  return (
    <BenchFrame
      id={id}
      status={
        error ||
        local.error ||
        job?.error ||
        local.hint ||
        (r?.metrics
          ? Object.values(r.metrics).join(" × ")
          : active
            ? "Preview"
            : "Open an image")
      }
      commands={
        active && (
          <>
            {!blank && (
              <Button variant="outline" onClick={local.clear}>
                {batch ? "Clear" : "New image"}
              </Button>
            )}
            <Button
              disabled={!r || busy}
              onClick={() =>
                ascii
                  ? exportAs("PNG")
                  : batch
                    ? exportAs(String(o.format))
                    : r && downloadResult(r.value, r.mime, r.filename)
              }
            >
              {ascii
                ? "Export PNG"
                : batch && local.files.length > 1
                  ? `Watermark ${local.files.length} images`
                  : "Download"}
            </Button>
          </>
        )
      }
      inspector={
        active && (
          <Inspector
            visual
            name={batch ? "Watermark" : "Settings"}
            spec={{
              ...spec,
              fields: spec.fields.filter(
                (f) =>
                  !hidden.includes(f.key) && !(ascii && f.key === "format"),
              ),
            }}
            options={o}
            change={(k, v) => set({ ...o, [k]: v })}
            open={open}
            setOpen={panel}
            summary={
              <>
                {blank && (
                  <div className="p-3">
                    <MenuSelect
                      label="Preset"
                      value={
                        Object.keys(sizes).find(
                          (k) =>
                            sizes[k][0] === o.width && sizes[k][1] === o.height,
                        ) || "Custom"
                      }
                      options={["Custom", ...Object.keys(sizes)]}
                      change={(k) => {
                        if (sizes[k])
                          set({ ...o, width: sizes[k][0], height: sizes[k][1] })
                      }}
                    />
                  </div>
                )}
              </>
            }
          />
        )
      }
    >
      <div className="tool-stage">
        {!active ? (
          <FilePicker
            image
            multiple={batch}
            label="Open images"
            title={batch ? "Drop images to watermark" : "Drop an image"}
            description="Open a local image to see the preview."
            accept="image/*"
            onFiles={local.add}
          />
        ) : (
          <>
            <section className="panel">
              {url ? (
                <img
                  className="mx-auto max-h-[64vh] object-contain"
                  alt="Output preview"
                  src={url}
                />
              ) : r && typeof r.value === "string" ? (
                <pre className="overflow-auto text-xs leading-none">
                  {r.value}
                </pre>
              ) : (
                <p>{job?.error || "Rendering preview…"}</p>
              )}
            </section>
            {batch && (
              <>
                <input
                  ref={add}
                  hidden
                  multiple
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    local.add(Array.from(e.target.files || []))
                    e.target.value = ""
                  }}
                />
                <Button variant="outline" onClick={() => add.current?.click()}>
                  Add images ({local.files.length})
                </Button>
              </>
            )}
            {ascii && r && (
              <div className="toolbar">
                <CopyButton label="Copy text" text={String(r.value)} />
                <Button variant="outline" onClick={() => exportAs("Text")}>
                  Text file
                </Button>
                <Button variant="outline" onClick={() => exportAs("HTML")}>
                  HTML
                </Button>
              </div>
            )}
            {blank && (
              <div className="toolbar">
                <Button variant="outline" onClick={() => exportAs("SVG", true)}>
                  Copy SVG
                </Button>
                <Button variant="outline" onClick={copyUri}>
                  Copy data URI
                </Button>
              </div>
            )}
          </>
        )}
        {(error || local.error) && <p role="alert">{error || local.error}</p>}
      </div>
    </BenchFrame>
  )
}
