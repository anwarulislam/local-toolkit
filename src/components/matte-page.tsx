"use client"
import { useEffect, useState, useRef } from "react"
import { Eye, Pipette, X } from "lucide-react"
import { BenchFrame } from "./bench-frame"
import { useImageJob } from "./use-image-job"
import { ChoiceRow, Inspector } from "./inspector"
import { Amount, ColorPair } from "./codes/controls"
import { Button } from "./ui/button"
import { FieldGroup, FieldSet, FieldLegend, FieldLabel } from "./ui/field"
import { Checkbox } from "./ui/checkbox"
import { Alert, AlertDescription } from "./ui/alert"
import { FilePicker, Shortcut } from "./file-picker"
import { describeTool, runTool, type Options } from "@/core"
import { matteMethods } from "@/core/engines/matte-specs"
import { downloadResult } from "./pdf/use-document"
const tips: Record<string, string> = {
  "remove-background":
    "Use this tool on plain or near-solid backgrounds. Busy photographic scenes need a different method.",
  "signature-extractor":
    "Photograph the signature on plain paper in even light. Increase tolerance until the paper disappears.",
}
export function MattePage({ id }: { id: string }) {
  const spec = describeTool(id),
    defaults = () =>
      Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
    [o, set] = useState<Options>(defaults),
    [open, setOpen] = useState(false),
    [held, hold] = useState(false),
    [pick, picking] = useState(false),
    [tip, showTip] = useState(true),
    [error, setError] = useState(""),
    [busy, saving] = useState(false),
    job = useImageJob(id, o),
    image = useRef<HTMLImageElement>(null),
    method = String(o.method),
    green = method === "Green screen",
    m = job.result?.metrics,
    selected = String(
      o.target === "auto" ? m?.background || "#ffffff" : o.target,
    )
  useEffect(() => {
    if (job.file) setOpen(!matchMedia("(max-width:760px)").matches)
  }, [job.file])
  const change = (k: string, v: string | number | boolean) => {
    setError("")
    set((prev) => ({ ...prev, [k]: v }))
  }
  const reset = () => {
    job.clear()
    hold(false)
    picking(false)
    set(defaults())
    setError("")
  }
  async function exportImage(format: string) {
    if (!job.file) return
    saving(true)
    try {
      const r =
        format === "PNG" && job.result
          ? job.result
          : await runTool(id, job.file, { ...o, format })
      downloadResult(r.value, r.mime, r.filename)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export failed.")
    } finally {
      saving(false)
    }
  }
  function sample(rx: number, ry: number) {
    const im = image.current
    if (!pick || !im || !im.naturalWidth) return
    const cv = document.createElement("canvas")
    cv.width = cv.height = 1
    const ctx = cv.getContext("2d")
    if (!ctx) return
    ctx.drawImage(
      im,
      Math.min(
        im.naturalWidth - 1,
        Math.max(0, Math.floor(rx * im.naturalWidth)),
      ),
      Math.min(
        im.naturalHeight - 1,
        Math.max(0, Math.floor(ry * im.naturalHeight)),
      ),
      1,
      1,
      0,
      0,
      1,
      1,
    )
    const pixel = ctx.getImageData(0, 0, 1, 1).data
    change(
      "target",
      "#" +
        Array.from(pixel.slice(0, 3), (v) =>
          v.toString(16).padStart(2, "0"),
        ).join(""),
    )
    picking(false)
  }
  return (
    <BenchFrame
      id={id}
      visual
      status={
        error ||
        job.error ||
        (m
          ? "Background " + m.background + " · " + m.removed + "% removed"
          : job.file
            ? "Processing image…"
            : "Open an image")
      }
      commands={
        job.file && (
          <>
            <Button variant="ghost" size="sm" onClick={reset}>
              New image
            </Button>
            <Button
              variant="outline"
              size="sm"
              aria-pressed={held}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId)
                hold(true)
              }}
              onPointerUp={() => hold(false)}
              onLostPointerCapture={() => hold(false)}
              onBlur={() => hold(false)}
              onKeyDown={(e) => {
                if (["Enter", " "].includes(e.key)) {
                  e.preventDefault()
                  hold(true)
                }
              }}
              onKeyUp={() => hold(false)}
            >
              <Eye />
              Hold for original
            </Button>
            <Button
              size="sm"
              disabled={busy || !job.result}
              onClick={() => void exportImage("PNG")}
            >
              Export PNG
            </Button>
          </>
        )
      }
      inspector={
        job.file && (
          <Inspector
            spec={spec}
            name="Background removal"
            open={open}
            setOpen={setOpen}
            options={o}
            change={change}
            visual
            wrapControls={() => (
              <FieldGroup className="doc-settings">
                <FieldSet>
                  <FieldLegend>Method</FieldLegend>
                  <ChoiceRow
                    label="Removal method"
                    values={matteMethods}
                    value={method}
                    set={(v) =>
                      set((prev) => ({
                        ...prev,
                        method: v,
                        tolerance: v === "Green screen" ? 50 : 12,
                      }))
                    }
                  />
                  <small>
                    {green
                      ? "Removes green or blue screen pixels and suppresses colour spill on edges."
                      : method === "Everywhere"
                        ? "Remove matching pixels throughout the image, including holes inside a shape."
                        : "Remove matching pixels connected to the outside edges."}
                  </small>
                </FieldSet>
                <FieldSet>
                  <FieldLegend>Background colour</FieldLegend>
                  <ColorPair
                    label="Background colour"
                    value={selected}
                    change={(v) => change("target", v)}
                  />
                  <small>
                    {o.target === "auto"
                      ? "Detected from the image edges"
                      : "Selected colour"}
                  </small>
                  <div className="flex flex-wrap gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      aria-pressed={pick}
                      onClick={() => picking(!pick)}
                    >
                      <Pipette />
                      {pick ? "Cancel pick" : "Pick from image"}
                    </Button>
                    {o.target !== "auto" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => change("target", "auto")}
                      >
                        Auto
                      </Button>
                    )}
                  </div>
                </FieldSet>
                <FieldSet>
                  <FieldLegend>Refine</FieldLegend>
                  <Amount
                    label="Tolerance"
                    min={1}
                    max={green ? 95 : 60}
                    value={Number(o.tolerance)}
                    change={(v) => change("tolerance", v)}
                  />
                  <Amount
                    label="Edge softness"
                    min={0}
                    max={6}
                    step={0.5}
                    unit="px"
                    value={Number(o.softness)}
                    change={(v) => change("softness", v)}
                  />
                  {!green && (
                    <FieldLabel>
                      <Checkbox
                        checked={!!o.fringe}
                        onCheckedChange={(v) => change("fringe", v === true)}
                      />
                      Remove colour fringe
                    </FieldLabel>
                  )}
                </FieldSet>
                <FieldSet>
                  <FieldLegend>Export</FieldLegend>
                  <FieldLabel>
                    <Checkbox
                      checked={!!o.replace}
                      onCheckedChange={(v) => change("replace", v === true)}
                    />
                    Replace with a colour
                  </FieldLabel>
                  {!!o.replace && (
                    <ColorPair
                      label="New background"
                      value={String(o.color)}
                      change={(v) => change("color", v)}
                    />
                  )}
                  <Button
                    variant="outline"
                    disabled={busy || !job.result}
                    onClick={() => void exportImage("WebP")}
                  >
                    Export WebP
                  </Button>
                </FieldSet>
              </FieldGroup>
            )}
          />
        )
      }
    >
      {tip && tips[id] && (
        <div className="matte-note">
          <span>{tips[id]}</span>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Dismiss tip"
            onClick={() => showTip(false)}
          >
            <X />
          </Button>
        </div>
      )}
      {(error || job.error) && (
        <Alert>
          <AlertDescription>{error || job.error}</AlertDescription>
        </Alert>
      )}
      <div
        className={"canvas-zone" + (job.file ? " loaded" : "")}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          e.stopPropagation()
          job.load(Array.from(e.dataTransfer.files))
        }}
      >
        {!job.file ? (
          <FilePicker
            label="Open a local file"
            title="Drop an image"
            description="Remove a solid background and export the result locally."
            image
            accept={spec.accept}
            onFiles={job.load}
          >
            <small>
              or paste <Shortcut letter="V" />
            </small>
          </FilePicker>
        ) : (
          <>
            {pick && (
              <small>Choose a background pixel in the original image.</small>
            )}
            {(job.output || job.source) && (
              <img
                ref={image}
                src={
                  (pick || held ? job.source : job.output || job.source) ||
                  undefined
                }
                alt={
                  pick || held ? "Original image" : "Background removal preview"
                }
                style={{ cursor: pick ? "crosshair" : undefined }}
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect()
                  sample(
                    (e.clientX - r.x) / r.width,
                    (e.clientY - r.y) / r.height,
                  )
                }}
              />
            )}
          </>
        )}
      </div>
    </BenchFrame>
  )
}
