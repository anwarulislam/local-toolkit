"use client"
import { useState, useEffect } from "react"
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
import { isStudio } from "@/core/engines/studio-specs"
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
export function VisualStage(props: {
  id: string
  reopen: string
  spec: Spec
  file: File | null
  source: string
  output: string
  options: Options
  patch: (values: Options) => void
  change: (k: string, v: Option) => void
  result: Result | null
  error: string
  busy: boolean
  load: (f: File[]) => void
  clear: () => void
  download: () => void
  undo?: () => void
  redo?: () => void
  canUndo?: boolean
  canRedo?: boolean
  open: boolean
  setOpen: (v: boolean) => void
  marks?: Mark[]
  markIndex?: number
  setIndex?: (v: number) => void
  mode?: string
  setMode?: (v: string) => void
  onPosition?: (e: React.PointerEvent<HTMLImageElement>) => void
  sourceSize: { w: number; h: number } | null
}) {
  const p = {
    undo: () => {},
    redo: () => {},
    canUndo: false,
    canRedo: false,
    marks: [] as Mark[],
    markIndex: 0,
    setIndex: (_v: number) => {},
    mode: "Design",
    setMode: (_v: string) => {},
    onPosition: undefined,
    ...props,
  }

  const [exporting, setExporting] = useState(false),
    [locked, setLocked] = useState(true),
    [msg, setMsg] = useState(""),
    studio = isStudio(p.id),
    compress = p.id === "image-compress",
    resize = p.id === "image-resize",
    ready = !!p.result && !p.busy && !p.error,
    blob = p.result?.value instanceof Blob ? p.result.value : null,
    metrics = p.result?.metrics
  const size =
      metrics?.Dimensions?.toString().replace(/ px$/, "") ??
      (metrics?.Width ? `${metrics.Width} × ${metrics.Height}` : ""),
    sourceDims = p.sourceSize ? `${p.sourceSize.w} × ${p.sourceSize.h}` : "",
    name = byId.get(p.id)!.name,
    title = studio ? "Drop or paste a screenshot" : "Drop or paste an image"
  useEffect(() => {
    // A paste with no focused control belongs to the active image canvas.
    function paste(e: ClipboardEvent) {
      if (
        e.defaultPrevented ||
        document.querySelector('[role="dialog"]') ||
        !(
          e.target === document.body ||
          e.target === document.documentElement ||
          e.target === document
        )
      )
        return
      const file = e.clipboardData?.files[0]
      if (file && file.type.startsWith("image/")) {
        e.preventDefault()
        p.load([file])
      }
    }
    document.addEventListener("paste", paste)
    return () => document.removeEventListener("paste", paste)
  }, [p.load])
  function change(k: string, v: Option) {
    if (
      resize &&
      locked &&
      p.options.mode === "Pixels" &&
      (k === "width" || k === "height") &&
      typeof v === "number" &&
      v > 0 &&
      p.sourceSize
    ) {
      const ratio = p.sourceSize.w / p.sourceSize.h
      const paired = Math.round(k === "width" ? v / ratio : v * ratio)
      p.patch({
        [k]: v,
        [k === "width" ? "height" : "width"]: Math.max(
          1,
          Math.min(8192, paired),
        ),
      })
    } else p.change(k, v)
  }
  const resizePresets = resize ? (
    <div className="resize-presets">
      {p.options.mode === "Pixels" && (
        <Button
          size="sm"
          variant="outline"
          aria-pressed={locked}
          onClick={() => {
            setLocked(!locked)
            if (!locked && p.sourceSize)
              p.patch({
                height: Math.max(
                  1,
                  Math.min(
                    8192,
                    Math.round(
                      (Number(p.options.width) * p.sourceSize.h) /
                        p.sourceSize.w,
                    ),
                  ),
                ),
              })
          }}
        >
          Lock aspect ratio
        </Button>
      )}
      <div aria-label="Quick scales" className="scale-presets">
        {[25, 50, 75, 100].map((percent) => (
          <Button
            key={percent}
            size="sm"
            variant="outline"
            aria-pressed={
              p.options.mode === "Percentage" && p.options.percent === percent
            }
            onClick={() => p.patch({ mode: "Percentage", percent })}
          >
            {percent}%
          </Button>
        ))}
      </div>
      <details>
        <summary>Size presets</summary>
        <div className="preset-list">
          {(
            [
              [1920, 1080],
              [1280, 720],
              [1080, 1080],
              [1080, 1920],
              [1200, 630],
              [512, 512],
            ] as const
          ).map(([w, h]) => (
            <Button
              size="sm"
              key={w + "x" + h}
              variant="ghost"
              onClick={() => {
                setLocked(false)
                p.patch({ mode: "Pixels", width: w, height: h })
              }}
            >
              {w} × {h}
            </Button>
          ))}
        </div>
        <small>
          Fixed presets use both dimensions. Choose Fit inside to preserve
          proportions.
        </small>
      </details>
    </div>
  ) : undefined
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
  useEffect(() => {
    if (!studio || !p.file) return
    const handler = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        document.querySelector("[role=dialog]") ||
        (e.target instanceof Element &&
          e.target.closest("input,textarea,[contenteditable=true]"))
      )
        return
      const k = e.key.toLowerCase()
      if ((e.ctrlKey || e.metaKey) && k === "z") {
        e.preventDefault()
        if (e.shiftKey) p.redo()
        else p.undo()
        return
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const tool = (
        {
          v: "Select",
          a: "Arrow",
          t: "Text",
          r: "Box",
          h: "Highlight",
          x: "Cover",
          p: "Pixelate",
        } as Record<string, string>
      )[k]
      if (tool) {
        e.preventDefault()
        mode(tool)
      }
    }
    document.addEventListener("keydown", handler)
    return () => document.removeEventListener("keydown", handler)
  })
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
        data-tool-save
        aria-keyshortcuts="Control+s Meta+s"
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
    ) : !studio && metrics && !p.spec.fields.length ? (
      <section className="side-section">
        <h2>Result</h2>
        <dl className="size-metrics">
          {Object.entries(metrics).map(([key, value]) => (
            <div key={key}>
              <dt>{key}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>
    ) : undefined
  const inspector =
    p.file && (p.spec.fields.length || metrics) ? (
      <Inspector
        name={name}
        spec={p.spec}
        options={p.options}
        change={change}
        extra={resizePresets}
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
        {p.reopen && (
          <p className="reopen-note" role="status">
            Choose {p.reopen} again to continue.
          </p>
        )}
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
            values={["0.25×", "0.5×", "1×", "2×", "3×"]}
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
