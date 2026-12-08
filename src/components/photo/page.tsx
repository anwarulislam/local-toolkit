"use client"
import { useEffect, useRef, useState } from "react"
import {
  MousePointer2,
  Crop,
  SlidersHorizontal,
  Blend,
  Type,
  Square,
  Circle,
  MoveUpRight,
  Minus,
  Brush,
  Eraser,
  Frame,
  Layers,
  ImagePlus,
  Undo2,
  Redo2,
  Save,
  Download,
  ImageUp,
} from "lucide-react"
import { byId } from "@/catalog"
import { describeTool } from "@/core/manifest"
import { openPhoto } from "@/core/engines/photo"
import { renderPhoto } from "./render"
import {
  newPhoto,
  textLayer,
  layer,
  type Tool,
  type Photo,
} from "@/core/engines/photo-model"
import { BenchFrame } from "../bench-frame"
import { FilePicker, Shortcut } from "../file-picker"
import { useLocalImages } from "../use-local-images"
import { Inspector } from "../inspector"
import { Button } from "../ui/button"
import { downloadResult } from "../pdf/use-document"
import { PhotoStage, type Update } from "./stage"
import { PhotoPanel } from "./panel"
import { PhotoExport } from "./export"
import "./photo.css"

const modes = [
  ["Select", MousePointer2, "Select & move"],
  ["Crop", Crop, "Crop, rotate & perspective"],
  ["Adjust", SlidersHorizontal, "Adjust"],
  ["Filters", Blend, "Filters"],
  ["Text", Type, "Text"],
  ["Rectangle", Square, "Rectangle"],
  ["Ellipse", Circle, "Ellipse"],
  ["Arrow", MoveUpRight, "Arrow"],
  ["Line", Minus, "Line"],
  ["Brush", Brush, "Brush"],
  ["Eraser", Eraser, "Eraser"],
  ["Frame", Frame, "Frame & border"],
  ["Layers", Layers, "Layers"],
] as const
export function PhotoPage({ id }: { id: string }) {
  const local = useLocalImages(id, true),
    file = local.files[0],
    [loaded, setLoaded] = useState<{
      file: File
      bitmap: ImageBitmap
      key: number
    }>(),
    [error, E] = useState(""),
    revision = useRef(0)
  useEffect(() => {
    E("")
    if (!file) {
      setLoaded(undefined)
      return
    }
    let active = true,
      bitmap: ImageBitmap | undefined
    openPhoto(file)
      .then((im) => {
        if (!active) {
          im.close()
          return
        }
        bitmap = im
        setLoaded({ file, bitmap: im, key: ++revision.current })
      })
      .catch((e) => {
        if (active) E(e.message)
      })
    return () => {
      active = false
      bitmap?.close()
    }
  }, [file])
  if (loaded && loaded.file === file)
    return (
      <Editor
        key={loaded.key}
        id={id}
        file={file}
        bitmap={loaded.bitmap}
        replace={local.add}
        error={local.error}
      />
    )
  return (
    <BenchFrame
      id={id}
      visual
      status={
        error ||
        local.error ||
        local.hint ||
        (file ? "Opening image…" : "Open an image")
      }
    >
      <div className="canvas-zone">
        <FilePicker
          image
          label="Choose photo"
          title={id === "image-crop" ? "Crop an image" : "Open a photo"}
          description="Drop an image here to edit it on your device."
          accept="image/*,.heic,.avif"
          onFiles={local.add}
        >
          <span>
            or paste <Shortcut letter="V" />
          </span>
        </FilePicker>
        {(error || local.error) && (
          <p role="alert" className="canvas-error">
            {error || local.error}
          </p>
        )}
      </div>
    </BenchFrame>
  )
}
type History = {
  past: Photo[]
  now: Photo
  future: Photo[]
  group?: string
  time: number
}
function Editor({
  id,
  file,
  bitmap,
  replace,
  error,
}: {
  id: string
  file: File
  bitmap: ImageBitmap
  replace: (f: File[]) => void
  error: string
}) {
  const size = { w: bitmap.width, h: bitmap.height },
    isText = id === "add-text-to-image",
    name = file.name.replace(/\.[^.]+$/, "") + "-edited",
    [history, set] = useState<History>(() => {
      const now = newPhoto(size)
      if (isText) now.layers.push(textLayer(now.crop, "Your text"))
      return { past: [], now, future: [], time: 0 }
    }),
    p = history.now,
    [mode, M] = useState<Tool>(
      id === "image-filters"
        ? "Filters"
        : id === "photo-editor"
          ? "Adjust"
          : isText
            ? "Select"
            : "Crop",
    ),
    [selected, select] = useState(isText ? 0 : -1),
    [open, O] = useState(() => !matchMedia("(max-width:760px)").matches),
    [exporting, show] = useState(false),
    [saving, S] = useState(false),
    [message, N] = useState(""),
    [ink, setInk] = useState("#ef4444"),
    [weight, setWeight] = useState(
      Math.max(1, Math.round(Math.min(size.w, size.h) / 130)),
    ),
    add = useRef<HTMLInputElement>(null),
    pick = useRef<HTMLInputElement>(null),
    resources = useRef(new Set<ImageBitmap>()),
    alive = useRef(true)
  useEffect(() => {
    alive.current = true
    const images = resources.current
    return () => {
      alive.current = false
      for (const im of images) im.close()
    }
  }, [])
  useEffect(() => {
    // History owns bitmap references until an edit falls out of the undo stack.
    const retained = new Set(
      [...history.past, history.now, ...history.future].flatMap((entry) =>
        entry.layers.map((l) => l.bitmap),
      ),
    )
    for (const im of resources.current)
      if (!retained.has(im)) {
        im.close()
        resources.current.delete(im)
      }
  }, [history])
  const update: Update = (patch, group) => {
    N("")
    const time = Date.now()
    set((h) => ({
      past:
        group &&
        group === h.group &&
        (group.startsWith("drag-") || time - h.time < 500)
          ? h.past
          : [...h.past.slice(-39), h.now],
      now: { ...h.now, ...patch },
      future: [],
      group,
      time,
    }))
  }
  function travel(back: boolean) {
    set((h) => {
      const next = back ? h.past.at(-1) : h.future[0]
      if (!next) return h
      return {
        now: next,
        time: 0,
        past: back ? h.past.slice(0, -1) : [...h.past, h.now],
        future: back ? [h.now, ...h.future] : h.future.slice(1),
      }
    })
    N("")
    select(-1)
  }
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (
        exporting ||
        document.querySelector("[role=dialog]") ||
        (e.target as HTMLElement)?.closest(
          "textarea,input,[contenteditable=true]",
        )
      )
        return
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault()
        travel(!e.shiftKey)
      }
      if (
        e.key === "Enter" &&
        mode === "Crop" &&
        (e.target as HTMLElement)?.closest(".photo-selection")
      ) {
        e.preventDefault()
        M("Adjust")
      }
    }
    window.addEventListener("keydown", keys)
    return () => window.removeEventListener("keydown", keys)
  }, [exporting, mode])
  function choose(m: Tool) {
    M(m)
    O(!matchMedia("(max-width:760px)").matches)
  }
  async function insert(f?: File) {
    if (!f) return
    try {
      const im = await openPhoto(f)
      if (!alive.current) {
        im.close()
        return
      }
      resources.current.add(im)
      const c = p.crop,
        s = Math.min(c.w / im.width, c.h / im.height) * 0.55
      const l = {
        ...layer("Image", { x: c.x + c.w / 2, y: c.y + c.h / 2 }, c.w),
        w: im.width * s,
        h: im.height * s,
        bitmap: im,
      }
      update({ layers: [...p.layers, l] })
      select(p.layers.length)
      choose("Select")
    } catch (e) {
      N(String(e))
    }
  }
  async function save() {
    S(true)
    try {
      const blob = await renderPhoto({
        bitmap,
        photo: p,
        width: p.crop.w,
        height: p.crop.h,
        format: "PNG",
        quality: 100,
      })
      if (alive.current) downloadResult(blob, blob.type, name + ".png")
    } catch (e) {
      N(String(e))
    } finally {
      S(false)
    }
  }
  const insertButton = () => add.current?.click()
  return (
    <BenchFrame
      id={id}
      visual
      status={
        error ||
        message ||
        size.w +
          " × " +
          size.h +
          " → " +
          p.crop.w +
          " × " +
          p.crop.h +
          " · " +
          file.name
      }
      commands={
        <div className="photo-commands">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Open another photo"
            title="Open another photo"
            onClick={() => pick.current?.click()}
          >
            <ImageUp />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            title="Undo"
            aria-label="Undo"
            disabled={!history.past.length}
            onClick={() => travel(true)}
          >
            <Undo2 />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            title="Redo"
            aria-label="Redo"
            disabled={!history.future.length}
            onClick={() => travel(false)}
          >
            <Redo2 />
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-label="Save"
            title="Save as PNG"
            disabled={saving}
            onClick={save}
          >
            <Save />
            <span>Save</span>
          </Button>
          <Button
            size="sm"
            aria-label="Export"
            title="Export"
            onClick={() => show(true)}
          >
            <Download />
            <span>Export</span>
          </Button>
        </div>
      }
      rail={
        <div
          className="mode-rail"
          role="group"
          aria-label="Photo editing tools"
        >
          {modes.map(([key, Icon, label]) => (
            <Button
              key={key}
              variant="ghost"
              size="icon"
              title={label}
              aria-label={label}
              aria-pressed={mode === key}
              onClick={() => choose(key)}
            >
              <Icon />
            </Button>
          ))}
          <Button
            variant="ghost"
            size="icon"
            title="Add image layer"
            aria-label="Add image layer"
            onClick={insertButton}
          >
            <ImagePlus />
          </Button>
        </div>
      }
      inspector={
        <Inspector
          visual
          name={byId.get(id)!.name}
          spec={describeTool(id)}
          options={{}}
          change={() => {}}
          open={open}
          setOpen={O}
          label={mode + " options"}
          wrapControls={() => (
            <PhotoPanel
              key={mode}
              {...{
                size,
                p,
                mode,
                update,
                choose,
                selected,
                select,
                ink,
                setInk,
                weight,
                setWeight,
              }}
              insert={insertButton}
            />
          )}
        />
      }
    >
      <div
        className="photo-stage"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          e.stopPropagation()
          if (e.dataTransfer.files.length) replace([...e.dataTransfer.files])
        }}
      >
        <input
          hidden
          ref={pick}
          type="file"
          aria-label="Replace photo"
          accept="image/*,.heic,.avif"
          onChange={(e) => {
            replace([...(e.target.files || [])])
            e.target.value = ""
          }}
        />
        <input
          hidden
          ref={add}
          type="file"
          aria-label="Choose layer image"
          accept="image/*"
          onChange={(e) => {
            void insert(e.target.files?.[0])
            e.target.value = ""
          }}
        />
        {(message || error || mode === "Crop") && (
          <div className="photo-hint" role="status">
            {message ||
              error ||
              "Drag the handles or choose an aspect ratio. Use the hand tool to pan."}
          </div>
        )}
        <PhotoStage
          {...{ bitmap, p, mode, update, select, choose, ink, weight }}
          index={selected}
        />
      </div>
      {exporting && (
        <PhotoExport {...{ bitmap, p, name }} close={() => show(false)} />
      )}
    </BenchFrame>
  )
}
