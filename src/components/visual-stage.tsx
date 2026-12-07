"use client"
import { useState } from "react"
import {
  Palette,
  MousePointer2,
  MoveUpRight,
  Type,
  Square,
  Highlighter,
  EyeOff,
  Grid2X2,
  Undo2,
  Redo2,
  X,
  Download,
  Copy,
} from "lucide-react"
import { Button } from "./ui/button"
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "./ui/dialog"
import { FilePicker, Shortcut } from "./file-picker"
import { Compare } from "./compare"
import { BenchFrame } from "./bench-frame"
import { StudioAnnotations } from "./studio-annotations"
import { Inspector, ChoiceRow } from "./inspector"
import type { Mark } from "@/core/engines/annotations"
import type { Spec, Options, Option, Result } from "@/core/types"
import { byId } from "@/catalog"
const modes = [
  ["Design", Palette],
  ["Select", MousePointer2],
  ["Arrow", MoveUpRight],
  ["Text", Type],
  ["Box", Square],
  ["Highlight", Highlighter],
  ["Cover", EyeOff],
  ["Pixelate", Grid2X2],
] as const
const bytes = (n: number) =>
  n >= 1048576
    ? (n / 1048576).toFixed(1) + " MB"
    : (n / 1024).toFixed(1) + " KB"
export function VisualStage(p: {
  id: string
  spec: Spec
  file: File | null
  source: string
  output: string
  options: Options
  change: (k: string, v: Option) => void
  result: Result | null
  error: string
  busy: boolean
  load: (f: File[]) => void
  clear: () => void
  download: () => void
  undo: () => void
  redo: () => void
  canUndo: boolean
  canRedo: boolean
  open: boolean
  setOpen: (v: boolean) => void
  marks: Mark[]
  markIndex: number
  setIndex: (v: number) => void
  mode: string
  setMode: (v: string) => void
  onPosition: (e: React.PointerEvent<HTMLImageElement>) => void
  sourceSize: { w: number; h: number } | null
}) {
  const [exporting, setExporting] = useState(false),
    [msg, setMsg] = useState(""),
    studio = p.id === "screenshot-studio",
    compress = p.id === "image-compress",
    resize = p.id === "image-resize",
    ready = !!p.result && !p.busy && !p.error,
    blob = p.result?.value instanceof Blob ? p.result.value : null,
    metrics = p.result?.metrics
  const size =
      metrics?.Dimensions ??
      (metrics?.Width ? `${metrics.Width} × ${metrics.Height}` : ""),
    sourceDims = p.sourceSize ? `${p.sourceSize.w} × ${p.sourceSize.h}` : "",
    name = byId.get(p.id)!.name,
    title = studio ? "Drop or paste a screenshot" : "Drop or paste an image"
  const settings = studio
    ? "Design"
    : compress
      ? "Compression"
      : resize
        ? "Resize"
        : "Settings"
  const status = p.error
    ? "Could not process this image"
    : p.busy
      ? "Updating preview…"
      : p.file
        ? [
            p.file.name,
            sourceDims,
            size && size !== sourceDims ? "→ " + size : "",
            blob ? bytes(blob.size) : "",
          ]
            .filter(Boolean)
            .join(" · ")
        : title
  const mode = (s: string) => {
    p.setMode(s)
    if (s !== "Design" && s !== "Select" && p.marks.length < 40) {
      p.setIndex(p.marks.length)
      p.change(
        "annotations",
        JSON.stringify([
          ...p.marks,
          {
            type: s,
            x: 25,
            y: 30,
            w: 30,
            h: 20,
            color: s === "Cover" ? "#171717" : "#db744e",
            text: "Note",
          },
        ]),
      )
    }
  }
  const commands = p.file ? (
    <>
      {studio && (
        <>
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="Undo"
            disabled={!p.canUndo}
            onClick={p.undo}
          >
            <Undo2 />
          </Button>
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="Redo"
            disabled={!p.canRedo}
            onClick={p.redo}
          >
            <Redo2 />
          </Button>
        </>
      )}
      <Button
        size="sm"
        variant="ghost"
        aria-label={studio ? "New screenshot" : "Close image"}
        onClick={() => {
          p.clear()
          setMsg("")
          setExporting(false)
        }}
      >
        <X />
        <span>{studio ? "New" : "Close"}</span>
      </Button>
      <Button
        size="sm"
        aria-label={studio ? "Export screenshot" : "Download"}
        disabled={!ready}
        onClick={() => (studio ? setExporting(true) : p.download())}
      >
        <Download />
        {studio ? "Export" : "Download"}
      </Button>
    </>
  ) : undefined
  const rail =
    studio && p.file ? (
      <nav aria-label="Screenshot editing modes" className="mode-rail">
        {modes.map(([s, I]) => (
          <Button
            key={s}
            variant={p.mode === s ? "secondary" : "ghost"}
            size="icon-sm"
            title={s}
            aria-label={s}
            aria-pressed={p.mode === s}
            onClick={() => mode(s)}
          >
            <I />
          </Button>
        ))}
      </nav>
    ) : undefined
  const summary =
    compress && blob && p.file ? (
      <section className="side-section">
        <h2>Result</h2>
        <dl className="size-metrics">
          {[
            ["Original", bytes(p.file.size)],
            ["Output", bytes(blob.size)],
            ["Savings", Math.round((1 - blob.size / p.file.size) * 100) + "%"],
          ].map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <small>
          {sourceDims} → {size} px
        </small>
      </section>
    ) : undefined
  const inspector =
    p.file && (p.spec.fields.length || metrics) ? (
      <Inspector
        name={name}
        spec={p.spec}
        options={p.options}
        change={p.change}
        open={p.open}
        setOpen={p.setOpen}
        visual
        label={settings}
        summary={summary}
        wrapControls={(c) =>
          studio && p.mode !== "Design" ? (
            <div className="side-section">
              <h2>Annotations</h2>
              <StudioAnnotations
                marks={p.marks}
                index={p.markIndex}
                select={p.setIndex}
                save={(v) => p.change("annotations", JSON.stringify(v))}
              />
            </div>
          ) : (
            c
          )
        }
      />
    ) : undefined
  return (
    <BenchFrame
      id={p.id}
      visual
      commands={commands}
      rail={rail}
      inspector={inspector}
      status={status}
    >
      <div
        className={
          "canvas-zone" + (p.file ? " loaded" : "") + (studio ? " studio" : "")
        }
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          if (e.dataTransfer.files.length) p.load([...e.dataTransfer.files])
        }}
        onPaste={(e) => {
          if (e.clipboardData.files.length) {
            e.preventDefault()
            p.load([...e.clipboardData.files])
          }
        }}
      >
        {!p.file ? (
          <FilePicker
            label="Open a local file"
            title={title}
            description={byId.get(p.id)!.summary}
            image
            accept={p.spec.accept}
            onFiles={p.load}
          >
            <span className="paste-hint">
              or paste <Shortcut letter="V" />
            </span>
          </FilePicker>
        ) : (
          <>
            {p.error && (
              <div className="canvas-error" role="alert">
                {p.error}
              </div>
            )}
            {compress && p.source && p.output ? (
              <Compare
                source={p.source}
                output={p.output}
                label={String(p.options.format) + " " + p.options.quality + "%"}
              />
            ) : (
              <div className="image-mat">
                {(p.output || p.source) && (
                  <img
                    src={p.output || p.source}
                    alt={studio ? "Screenshot preview" : "Processed result"}
                    className={studio ? "studio-preview" : "bench-image"}
                    onPointerUp={p.onPosition}
                  />
                )}
              </div>
            )}
            {!studio && !compress && (
              <small className="preview-size">
                {size} px {blob && " · " + bytes(blob.size)}
              </small>
            )}
          </>
        )}
      </div>
      <Dialog
        open={exporting}
        onOpenChange={(v) => {
          setExporting(v)
          setMsg("")
        }}
      >
        <DialogContent>
          <DialogTitle>Export image</DialogTitle>
          <DialogDescription>
            Save your framed screenshot and annotations together.
          </DialogDescription>
          <ChoiceRow
            label="Format"
            values={["PNG", "WebP", "JPEG"]}
            value={String(p.options.format)}
            set={(v) => p.change("format", v)}
          />
          <ChoiceRow
            label="Scale"
            values={["0.5×", "1×", "2×", "3×"]}
            value={String(p.options.scale)}
            set={(v) => p.change("scale", v)}
          />
          <p role="status">
            {p.error ||
              (!ready
                ? "Preparing export…"
                : size + " px · " + (blob ? bytes(blob.size) : ""))}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              disabled={!ready || !blob}
              onClick={async () => {
                try {
                  await navigator.clipboard.write([
                    new ClipboardItem({ [blob!.type]: blob! }),
                  ])
                  setMsg("Copied image")
                } catch {
                  setMsg("Copy unavailable. Use Download instead.")
                }
              }}
            >
              <Copy />
              Copy
            </Button>
            <Button
              disabled={!ready}
              onClick={() => {
                p.download()
                setExporting(false)
              }}
            >
              <Download />
              Download
            </Button>
          </div>
          {msg && <p role="status">{msg}</p>}
        </DialogContent>
      </Dialog>
    </BenchFrame>
  )
}
