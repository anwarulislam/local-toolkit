"use client"
import { useEffect, useState } from "react"
import { Download, Eye, RotateCcw } from "lucide-react"
import { describeTool } from "@/core/manifest"
import { effectKeys, effectModes } from "@/core/engines/effects-specs"
import type { Options, Option } from "@/core/types"
import { byId } from "@/catalog"
import { BenchFrame } from "./bench-frame"
import { useImageJob } from "./use-image-job"
import { FilePicker, Shortcut } from "./file-picker"
import { Inspector } from "./inspector"
import { Button } from "./ui/button"
import { FieldSet, FieldLegend } from "./ui/field"
import { Input } from "./ui/input"
import { ToggleGroup, ToggleGroupItem } from "./ui/toggle-group"
function EffectColor({
  label,
  value,
  change,
}: {
  label: string
  value: string
  change: (v: string) => void
}) {
  const [draft, setDraft] = useState(value)
  useEffect(() => setDraft(value), [value])
  return (
    <div className="flex gap-2">
      <Input
        className="w-10 p-1"
        aria-label={label}
        type="color"
        value={value}
        onChange={(e) => change(e.target.value)}
      />
      <Input
        aria-label={label + " hex value"}
        value={draft}
        maxLength={7}
        onBlur={() => setDraft(value)}
        onChange={(e) => {
          setDraft(e.target.value)
          if (/^#[\da-f]{6}$/i.test(e.target.value)) change(e.target.value)
        }}
      />
    </div>
  )
}
export function EffectsWorkspace({ id }: { id: string }) {
  const spec = describeTool(id),
    defaults = () =>
      Object.fromEntries(spec.fields.map((f) => [f.key, f.initial]))
  const [opts, setOpts] = useState<Options>(defaults),
    [held, setHeld] = useState(false),
    [open, setOpen] = useState(true)
  const job = useImageJob(id, opts),
    mode = String(opts.effect),
    keys = effectKeys[mode] ?? [],
    colors = keys.filter(
      (k) => spec.fields.find((f) => f.key === k)?.type === "text",
    )
  const change = (k: string, v: Option) => setOpts((o) => ({ ...o, [k]: v }))
  const inputSpec = {
    ...spec,
    sections: [
      {
        title: "Adjust",
        keys: [...keys.filter((k) => !colors.includes(k)), "strength"],
      },
      { title: "Export", keys: ["format"] },
    ],
  }
  useEffect(() => {
    if (job.file) setOpen(!matchMedia("(max-width:760px)").matches)
  }, [job.file])
  const reset = () => {
    job.clear()
    setHeld(false)
    setOpts(defaults())
  }
  return (
    <BenchFrame
      id={id}
      visual
      commands={
        job.file && (
          <>
            <Button size="sm" variant="ghost" onClick={reset}>
              <RotateCcw />
              New image
            </Button>
            <Button
              size="sm"
              variant="outline"
              aria-pressed={held}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId)
                setHeld(true)
              }}
              onLostPointerCapture={() => setHeld(false)}
              onPointerUp={() => setHeld(false)}
              onPointerCancel={() => setHeld(false)}
              onBlur={() => setHeld(false)}
              onKeyDown={(e) => {
                if ([" ", "Enter"].includes(e.key)) {
                  e.preventDefault()
                  setHeld(true)
                }
              }}
              onKeyUp={() => setHeld(false)}
            >
              <Eye />
              Hold for original
            </Button>
            <Button
              size="sm"
              disabled={!job.result || !job.output}
              onClick={() => {
                if (job.output && job.result) {
                  const a = document.createElement("a")
                  a.href = job.output
                  a.download = job.result.filename
                  a.click()
                }
              }}
            >
              <Download />
              Export
            </Button>
          </>
        )
      }
      status={
        job.error
          ? "Check input"
          : job.busy
            ? "Processing…"
            : job.result?.metrics
              ? `${job.result.metrics.Width} × ${job.result.metrics.Height} · ${mode}`
              : "Ready"
      }
      inspector={
        job.file && (
          <Inspector
            name={byId.get(id)!.name}
            spec={inputSpec}
            options={opts}
            change={change}
            open={open}
            setOpen={setOpen}
            visual
            wrapControls={(controls) => (
              <>
                <FieldSet className="side-section">
                  <FieldLegend>Effect</FieldLegend>
                  <ToggleGroup
                    aria-label="Effect"
                    className="effects-grid"
                    value={[mode]}
                    onValueChange={(v) => {
                      if (v[0]) change("effect", v[0])
                    }}
                  >
                    {effectModes.map(([, label]) => (
                      <ToggleGroupItem
                        aria-label={label}
                        key={label}
                        value={label}
                      >
                        {label}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                </FieldSet>
                {controls}
              </>
            )}
            sectionStart={(title) =>
              title === "Adjust" &&
              colors.map((k) => (
                <EffectColor
                  key={k}
                  label={spec.fields.find((f) => f.key === k)!.label}
                  value={String(opts[k])}
                  change={(v) => change(k, v)}
                />
              ))
            }
          />
        )
      }
    >
      <div
        className={"canvas-zone" + (job.file ? " effects-canvas" : "")}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          e.stopPropagation()
          job.load(Array.from(e.dataTransfer.files))
        }}
      >
        {job.hint && <p role="status">Choose {job.hint} again to continue.</p>}
        {job.file ? (
          <>
            {job.error && (
              <p className="canvas-error" role="alert">
                {job.error}
              </p>
            )}
            {(job.output || job.source) && (
              <img
                src={
                  (held ? job.source : job.output || job.source) || undefined
                }
                alt={held ? "Original image" : "Effect preview"}
              />
            )}
          </>
        ) : (
          <FilePicker
            title="Drop an image"
            label="Open a local file"
            description="Apply effects locally in a background thread."
            accept={spec.accept}
            image
            onFiles={job.load}
          >
            <span className="paste-hint">
              or paste <Shortcut letter="V" />
            </span>
          </FilePicker>
        )}
      </div>
    </BenchFrame>
  )
}
