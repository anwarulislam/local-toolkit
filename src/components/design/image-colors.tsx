"use client"
import { useState } from "react"
import { describeTool, type Options } from "@/core"
import {
  imageColorSpecs,
  visionIds,
  visionModes,
  visionPalette,
} from "@/core/engines/image-colors-specs"
import { simulatedPalette } from "@/core/engines/image-colors"
import { BenchFrame } from "../bench-frame"
import { FilePicker } from "../file-picker"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { useImageJob } from "../use-image-job"
import { ChoiceRow } from "../inspector"
import { Amount } from "../codes/controls"
import { CopyButton } from "../copy-button"
import { downloadResult } from "../pdf/use-document"
function Simulation({
  id,
  file,
  mode,
}: {
  id: string
  file: File
  mode: string
}) {
  const [url, set] = useState(""),
    [error, fail] = useState("")
  useEffect(() => {
    let active = true,
      owned = ""
    const worker = new Worker(new URL("../../core/worker.ts", import.meta.url))
    worker.onmessage = ({ data }) => {
      if (active) {
        if (data.ok) {
          owned = URL.createObjectURL(data.result.value)
          set(owned)
        } else fail(data.error)
      }
      worker.terminate()
    }
    worker.onerror = () => fail("Unable to render preview.")
    worker.postMessage({ id, input: file, options: { mode } })
    return () => {
      active = false
      worker.terminate()
      if (owned) URL.revokeObjectURL(owned)
    }
  }, [id, file, mode])
  return (
    <figure>
      <figcaption>
        {mode}{" "}
        {url && (
          <a download={mode + ".png"} href={url}>
            PNG
          </a>
        )}
      </figcaption>
      {url && <img alt={mode} src={url} />} {error && <small>{error}</small>}
    </figure>
  )
}
import { useEffect } from "react"
export function ImageColorsPage({ id }: { id: string }) {
  const vision = visionIds.includes(id),
    spec = describeTool(id),
    [o, set] = useState<Options>(() =>
      Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
    ),
    job = useImageJob(id, o),
    [palette, edit] = useState(visionPalette),
    [notice, tell] = useState("")
  const rows: { color: string; hex: string; share: number }[] = JSON.parse(
    String(job.result?.metrics?.colors || "[]"),
  )
  let simulations: ReturnType<typeof simulatedPalette> = [],
    error = ""
  if (vision)
    try {
      simulations = simulatedPalette(palette)
    } catch (e) {
      error = String(e)
    }
  const picker = (
    <FilePicker
      image
      label="Choose image"
      title={vision ? "Add an image to simulate" : "Drop an image"}
      description={
        vision
          ? "Compare the same image across vision types."
          : "Extract dominant colors or click a pixel to sample it."
      }
      accept={imageColorSpecs[0].accept}
      onFiles={job.load}
    />
  )
  return (
    <BenchFrame
      id={id}
      status={
        notice ||
        job.error ||
        (vision
          ? "Simulations are approximations"
          : rows.length + " dominant colors")
      }
      commands={
        <>
          {job.file && (
            <Button variant="outline" onClick={job.clear}>
              {vision ? "Remove image" : "Close"}
            </Button>
          )}
          {!vision && job.result && (
            <CopyButton label="Copy CSS" text={String(job.result.value)} />
          )}
        </>
      }
    >
      <div className="tool-stage">
        {vision ? (
          <>
            <section className="panel">
              <label>
                Palette (hex colors)
                <Input value={palette} onChange={(e) => edit(e.target.value)} />
              </label>
              {error && <p role="alert">{error}</p>}
              {simulations.map((row) => (
                <div key={row.mode}>
                  <h3>{row.mode}</h3>
                  <div className="flex flex-wrap">
                    {row.colors.map((c, i) => (
                      <Button
                        variant="ghost"
                        key={i}
                        onClick={() =>
                          navigator.clipboard
                            .writeText(c)
                            .catch(() => tell("Clipboard unavailable."))
                        }
                      >
                        <span className="size-6" style={{ background: c }} />
                        {c}
                      </Button>
                    ))}
                  </div>
                </div>
              ))}
            </section>
            {job.file ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {visionModes.map((mode) => (
                  <Simulation
                    key={mode + job.source}
                    mode={mode}
                    file={job.file!}
                    id={id}
                  />
                ))}
              </div>
            ) : (
              picker
            )}
          </>
        ) : !job.file ? (
          picker
        ) : (
          <>
            <img
              className="max-h-[48vh] cursor-crosshair object-contain justify-self-center"
              src={job.source}
              alt="Click to sample a pixel"
              onClick={async (e) => {
                const im = e.currentTarget,
                  rect = im.getBoundingClientRect(),
                  c = document.createElement("canvas")
                c.width = c.height = 1
                const ctx = c.getContext("2d")!
                ctx.drawImage(
                  im,
                  Math.floor(
                    ((e.clientX - rect.left) * im.naturalWidth) / rect.width,
                  ),
                  Math.floor(
                    ((e.clientY - rect.top) * im.naturalHeight) / rect.height,
                  ),
                  1,
                  1,
                  0,
                  0,
                  1,
                  1,
                )
                const hex =
                  "#" +
                  Array.from(
                    ctx.getImageData(0, 0, 1, 1).data.subarray(0, 3),
                    (v) => v.toString(16).padStart(2, "0"),
                  ).join("")
                try {
                  await navigator.clipboard.writeText(hex)
                  tell("Copied " + hex)
                } catch {
                  tell(hex)
                }
              }}
            />
            <section className="panel">
              <Amount
                label="Colors"
                min={2}
                max={16}
                value={Number(o.colors)}
                change={(colors) => set({ ...o, colors })}
              />
              <ChoiceRow
                label="Format"
                values={["HEX", "RGB", "HSL"]}
                value={String(o.format)}
                set={(format) => set({ ...o, format })}
              />
              {rows.map((r) => (
                <div key={r.hex} className="toolbar">
                  <span className="size-8" style={{ background: r.hex }} />
                  {r.share}% {r.color}
                  <CopyButton label={"Copy " + r.color} text={r.color} />
                </div>
              ))}
              <pre>{String(job.result?.value || "")}</pre>
              {job.result && (
                <Button
                  variant="outline"
                  onClick={() =>
                    downloadResult(job.result!.value, "text/css", "palette.css")
                  }
                >
                  Download CSS
                </Button>
              )}
            </section>
          </>
        )}
      </div>
    </BenchFrame>
  )
}
