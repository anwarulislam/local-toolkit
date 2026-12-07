"use client"
import { useState, useEffect, useRef, useMemo } from "react"
import { byId } from "@/catalog"
import { describeTool, type Options, type Result } from "@/core"
import { compositions } from "@/core/engines/compose-specs"
import { BenchFrame } from "./bench-frame"
import { Button } from "./ui/button"
import { Input } from "./ui/input"
import { Alert, AlertDescription } from "./ui/alert"
import { FilePicker, Shortcut } from "./file-picker"
import { Inspector } from "./inspector"
import { ComposeControls } from "./compose-controls"
import { ComposeStage } from "./compose-stage"
import { useLocalImages } from "./use-local-images"
import { useObjectUrl } from "./use-image-job"
import { downloadResult } from "./pdf/use-document"
export function CompositionPage({ id }: { id: string }) {
  const spec = describeTool(id),
    split = id === "image-split",
    sprite = id === "sprite-sheet-generator",
    state = useLocalImages(id, split),
    { files } = state,
    has = !!files.length,
    [open, V] = useState(false),
    pick = useRef<HTMLInputElement>(null),
    defaults = useMemo(
      () => Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
      [spec],
    ),
    [o, O] = useState<Options>(defaults),
    [reply, R] = useState<{
      files: File[]
      o: Options
      r?: Result
      error?: string
    } | null>(null),
    [saving, S] = useState(false),
    [failed, F] = useState(""),
    job = useRef<Worker | null>(null)
  useEffect(() => {
    if (has) V(!matchMedia("(max-width:760px)").matches)
  }, [has])
  useEffect(() => () => job.current?.terminate(), [])
  useEffect(() => {
    F("")
    if (!files.length) return
    let w: Worker | undefined
    const timer = setTimeout(() => {
      w = new Worker(new URL("../core/worker.ts", import.meta.url))
      w.onmessage = ({ data }) => {
        if (data.item) return
        R({
          files,
          o,
          ...(data.ok ? { r: data.result } : { error: data.error }),
        })
        w?.terminate()
      }
      w.onerror = () => {
        R({ files, o, error: "Could not render this layout." })
        w?.terminate()
      }
      w.postMessage({
        id,
        input: split ? files[0] : files,
        options: { ...o, action: "Preview" },
      })
    }, 75)
    return () => {
      clearTimeout(timer)
      w?.terminate()
    }
  }, [files, id, o, split])
  const r = reply?.files === files && reply?.o === o ? reply.r : undefined,
    url = useObjectUrl(
      reply?.files === files && reply.r?.value instanceof Blob
        ? reply.r.value
        : null,
    ),
    error =
      failed ||
      state.error ||
      (reply?.files === files && reply.o === o ? reply.error : ""),
    patch = (v: Options) => O((p) => ({ ...p, ...v })),
    change = (k: string, v: string | boolean | number) =>
      patch(
        k === "layout" && !sprite ? { [k]: v, align: "Center" } : { [k]: v },
      )
  async function download() {
    if (!r || saving) return
    if (!split && !sprite) {
      downloadResult(r.value, r.mime, r.filename)
      return
    }
    S(true)
    F("")
    const w = new Worker(new URL("../core/worker.ts", import.meta.url))
    job.current = w
    const finish = () => {
      w.terminate()
      job.current = null
      S(false)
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
      F("The export could not be created.")
      finish()
    }
    w.postMessage({ id, input: split ? files[0] : files, options: o })
  }
  return (
    <BenchFrame
      id={id}
      visual
      status={
        r?.metrics
          ? (split
              ? r.metrics.Tiles + " tiles · "
              : sprite
                ? files.length + " sprites · "
                : "") +
            r.metrics.Width +
            " × " +
            r.metrics.Height +
            (split
              ? ""
              : " · " + Math.ceil((r.value as Blob).size / 1024) + " KB")
          : has
            ? "Rendering preview…"
            : "Add images"
      }
      commands={
        has && (
          <>
            <Button variant="outline" size="sm" onClick={state.clear}>
              {split ? "Close" : "Clear"}
            </Button>
            <Button size="sm" disabled={!r || saving} onClick={download}>
              {saving
                ? "Exporting…"
                : split
                  ? "Download " + Number(o.cols) * Number(o.rows) + " tiles"
                  : sprite
                    ? "Download ZIP"
                    : "Download"}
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
            setOpen={V}
            visual
            wrapControls={() => (
              <ComposeControls
                spec={spec}
                o={o}
                change={change}
                patch={patch}
                state={state}
                add={() => pick.current?.click()}
              />
            )}
          />
        )
      }
    >
      <Input
        ref={pick}
        hidden
        multiple={!split}
        type="file"
        aria-label="Add more images"
        accept={spec.accept}
        onChange={(e) => {
          state.add([...(e.target.files || [])])
          e.target.value = ""
        }}
      />
      <div
        className="compose-stage"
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
        {has ? (
          <ComposeStage id={id} url={url || ""} r={r} o={o} />
        ) : (
          <div className="canvas-zone">
            {state.hint && <p>Choose {state.hint} again to continue.</p>}
            <FilePicker
              label="Open local images"
              image
              multiple={!split}
              title={compositions[id][0]}
              description={compositions[id][1]}
              accept={spec.accept}
              onFiles={state.add}
            >
              <span className="paste-hint">
                or paste <Shortcut letter="V" />
              </span>
            </FilePicker>
          </div>
        )}
      </div>
    </BenchFrame>
  )
}
