"use client"
import { useEffect, useMemo, useRef, useState } from "react"
import { Plus, Download, Trash2, RotateCcw } from "lucide-react"
import { byId } from "@/catalog"
import { describeTool, type Options, type Result } from "@/core"
import { BenchFrame } from "./bench-frame"
import { FilePicker, Shortcut } from "./file-picker"
import { Inspector } from "./inspector"
import { TransformPanel } from "./transform-panel"
import { useLocalImages } from "./use-local-images"
import { useObjectUrl } from "./use-image-job"
import { Input } from "./ui/input"
import { Button } from "./ui/button"
import { Alert, AlertDescription } from "./ui/alert"
import { downloadResult } from "./pdf/use-document"
export function TransformPage({ id }: { id: string }) {
  const spec = describeTool(id),
    defaults = useMemo(
      () => Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
      [spec],
    ),
    [o, O] = useState<Options>(defaults),
    state = useLocalImages(id),
    { files, index } = state,
    f = files[index],
    [open, setOpen] = useState(false),
    pick = useRef<HTMLInputElement>(null),
    [saving, saveState] = useState(false),
    [failed, F] = useState(""),
    job = useRef<Worker | null>(null),
    [reply, R] = useState<{
      f: File
      o: Options
      r?: Result
      error?: string
    } | null>(null)
  const has = !!files.length
  useEffect(() => {
    if (has) setOpen(!matchMedia("(max-width:760px)").matches)
  }, [has])
  useEffect(() => () => job.current?.terminate(), [])
  useEffect(() => {
    F("")
    if (!f) return
    let w: Worker | undefined
    const timer = setTimeout(() => {
      w = new Worker(new URL("../core/worker.ts", import.meta.url))
      w.onmessage = ({ data }) => {
        if (data.item) return
        R({ f, o, ...(data.ok ? { r: data.result } : { error: data.error }) })
        w?.terminate()
      }
      w.onerror = () => {
        R({ f, o, error: "Could not render this image." })
        w?.terminate()
      }
      w.postMessage({ id, input: [f], options: o })
    }, 65)
    return () => {
      clearTimeout(timer)
      w?.terminate()
    }
  }, [id, f, o])
  const r = reply?.f === f && reply?.o === o ? reply?.r : undefined,
    preview = useObjectUrl(
      reply?.f === f && reply?.r?.value instanceof Blob ? reply.r.value : null,
    ),
    error =
      failed ||
      state.error ||
      (reply?.f === f && reply?.o === o ? reply?.error : ""),
    change = (k: string, v: string | number | boolean) =>
      O((p) => ({ ...p, [k]: v }))
  function save() {
    if (!r || saving) return
    if (files.length === 1) {
      downloadResult(r.value, r.mime, r.filename)
      return
    }
    saveState(true)
    F("")
    const w = new Worker(new URL("../core/worker.ts", import.meta.url))
    job.current = w
    const finish = () => {
      w.terminate()
      job.current = null
      saveState(false)
    }
    w.onmessage = ({ data }) => {
      if (data.item) return
      if (data.ok)
        downloadResult(
          data.result.value,
          data.result.mime,
          data.result.filename,
        )
      else F(data.error)
      finish()
    }
    w.onerror = () => {
      F("Could not export these images.")
      finish()
    }
    w.postMessage({ id, input: files, options: o })
  }
  return (
    <BenchFrame
      id={id}
      visual
      status={
        has
          ? files.length +
            " image" +
            (files.length === 1 ? "" : "s") +
            (r?.metrics
              ? " · " +
                r.metrics["Source width"] +
                "×" +
                r.metrics["Source height"] +
                " → " +
                r.metrics.Width +
                "×" +
                r.metrics.Height
              : " · Rendering…")
          : "Open images"
      }
      commands={
        has && (
          <>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => O({ ...defaults })}
            >
              <RotateCcw /> Reset
            </Button>
            <Input
              hidden
              type="file"
              ref={pick}
              multiple
              accept={spec.accept}
              aria-label="Add images"
              onChange={(e) => {
                state.add([...(e.target.files || [])])
                e.target.value = ""
              }}
            />
            <Button
              size="sm"
              variant="outline"
              onClick={() => pick.current?.click()}
            >
              <Plus /> Add
            </Button>
            <Button size="sm" disabled={!r || saving} onClick={save}>
              <Download />
              {saving
                ? "Exporting…"
                : files.length === 1
                  ? "Export"
                  : "Export " + files.length + " (ZIP)"}
            </Button>
          </>
        )
      }
      inspector={
        has && (
          <Inspector
            name={byId.get(id)!.name}
            spec={spec}
            options={o}
            change={change}
            open={open}
            setOpen={setOpen}
            visual
            wrapControls={() => <TransformPanel o={o} change={change} />}
          />
        )
      }
    >
      <div
        className="xf-stage"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          e.stopPropagation()
          state.add([...e.dataTransfer.files])
        }}
      >
        {error && (
          <Alert>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {!has ? (
          <div className="canvas-zone">
            {state.hint && <p>Choose {state.hint} again to continue.</p>}
            <FilePicker
              multiple
              image
              label="Open local images"
              title="Drop one or many images"
              description="Everything you set applies to all of them."
              accept={spec.accept}
              onFiles={state.add}
            >
              <span className="paste-hint">
                or paste <Shortcut letter="V" />
              </span>
            </FilePicker>
          </div>
        ) : (
          <>
            <div className="xf-checker">
              {preview ? (
                <img alt="Transform preview" src={preview} />
              ) : (
                <small>Rendering…</small>
              )}
            </div>
            <div aria-label="Open images" className="xf-files">
              {files.map((file, i) => (
                <div key={i}>
                  <Button
                    size="sm"
                    variant={i === index ? "secondary" : "ghost"}
                    aria-pressed={i === index}
                    onClick={() => state.select(i)}
                  >
                    {file.name}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={"Remove " + file.name}
                    onClick={() => state.remove(i)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </BenchFrame>
  )
}
