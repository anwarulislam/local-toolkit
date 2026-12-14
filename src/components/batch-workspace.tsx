"use client"
import { useEffect, useEffectEvent, useRef, useState } from "react"
import {
  Download,
  Play,
  Plus,
  X,
  Settings2,
  Image as ImageIcon,
} from "lucide-react"
import { BenchFrame } from "./bench-frame"
import { FilePicker } from "./file-picker"
import { Inspector } from "./inspector"
import { Alert, AlertDescription } from "./ui/alert"
import { Input } from "./ui/input"
import { Button } from "./ui/button"
import { Badge } from "./ui/badge"
import { byId } from "@/catalog"
import { checkBatchSize } from "@/core/engines/batch-specs"
import { describeTool } from "@/core/manifest"
import { pageHandoff } from "@/core/handoff"
import { consumeReopenHint } from "@/core/reopen"
import { rememberFile } from "./use-library"
import type { Options, BatchItem, Result } from "@/core/types"

function Thumbnail({ file }: { file: File }) {
  const [url, setUrl] = useState("")
  useEffect(() => {
    if (
      file.size > 32 * 1024 * 1024 ||
      !/^image\/(png|jpeg|webp|gif|avif|bmp)$/.test(file.type)
    )
      return
    const u = URL.createObjectURL(file)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [file])
  return url ? (
    <img
      className="size-12 shrink-0 rounded object-contain"
      alt=""
      loading="lazy"
      src={url}
      onError={() => setUrl("")}
    />
  ) : (
    <ImageIcon
      aria-hidden="true"
      className="size-12 shrink-0 text-muted-foreground"
    />
  )
}
type Entry = { file: File; key: number; overrides: Options }
function byteChange(before: number, after: number) {
  const delta = after - before
  return delta === 0
    ? "the same size"
    : Math.abs(delta).toLocaleString() +
        " bytes " +
        (delta > 0 ? "larger" : "smaller")
}
export function BatchWorkspace({ id }: { id: string }) {
  const spec = describeTool(id),
    name = byId.get(id)!.name
  const [entries, setEntries] = useState<Entry[]>([]),
    [defaults, setDefaults] = useState<Options>(() =>
      Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
    ),
    [selected, select] = useState<number | null>(null),
    [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [items, setItems] = useState<BatchItem[]>([]),
    [result, setResult] = useState<Result | null>(null),
    [message, setMessage] = useState(""),
    [error, setError] = useState("")
  const job = useRef<Worker | null>(null),
    picker = useRef<HTMLInputElement>(null),
    sequence = useRef(0)
  const target = entries.find((e) => e.key === selected)
  function invalidate() {
    job.current?.terminate()
    job.current = null
    setBusy(false)
    setItems([])
    setResult(null)
    setMessage("")
    setError("")
  }
  function add(files: File[]) {
    if (!files.length) return
    try {
      checkBatchSize([...entries.map((e) => e.file), ...files])
    } catch (e) {
      setError(String(e))
      return
    }
    invalidate()
    const next = files.map((file) => ({
      file,
      key: ++sequence.current,
      overrides: {},
    }))
    setEntries((all) => [...all, ...next])
    setOpen(!matchMedia("(max-width:760px)").matches)
    void (async () => {
      for (const f of files) await rememberFile(f, id)
    })()
  }
  const take = useEffectEvent(() => {
    const hint = consumeReopenHint(id)
    if (hint) {
      invalidate()
      setEntries([])
      select(null)
      setOpen(false)
      setMessage("Choose " + hint + " again to continue.")
    }
    add(pageHandoff.take(id))
  })
  useEffect(() => {
    const receive = () => take()
    const frame = requestAnimationFrame(receive)
    window.addEventListener("local-toolkit-open-files", receive)
    return () => {
      job.current?.terminate()
      job.current = null
      cancelAnimationFrame(frame)
      window.removeEventListener("local-toolkit-open-files", receive)
    }
  }, [id])
  function run() {
    invalidate()
    try {
      const w = new Worker(new URL("../core/worker.ts", import.meta.url))
      job.current = w
      setBusy(true)
      function end() {
        w.terminate()
        job.current = null
        setBusy(false)
      }
      w.onmessage = ({ data }) => {
        if (job.current !== w) return
        if (data.item) {
          setItems((prev) => [...prev, data.item])
          return
        }
        end()
        if (data.ok) setResult(data.result)
        else setError(data.error)
      }
      w.onerror = () => {
        if (job.current === w) {
          end()
          setError("The image worker stopped. Try a smaller batch.")
        }
      }
      w.postMessage({
        id,
        input: entries.map((e) => e.file),
        options: defaults,
        itemOptions: entries.map((e) => e.overrides),
      })
    } catch (e) {
      invalidate()
      setError(String(e))
    }
  }
  function download() {
    if (!(result?.value instanceof Blob)) return
    const url = URL.createObjectURL(result.value),
      a = document.createElement("a")
    a.href = url
    a.download = result.filename
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const showSavings = id === "batch-compress" || id === "batch-images"
  const status = busy
    ? `Processed ${items.length} of ${entries.length}`
    : result
      ? `${result.metrics?.Exported} exported · ${result.metrics?.Skipped} skipped`
      : message || "Ready"
  return (
    <BenchFrame
      id={id}
      status={status}
      commands={
        entries.length > 0 && (
          <>
            <Button
              variant="outline"
              size="sm"
              aria-label="Add images"
              onClick={() => picker.current?.click()}
            >
              <Plus />
              <span>Add</span>
            </Button>
            {busy ? (
              <Button
                aria-label="Cancel processing"
                size="sm"
                variant="outline"
                onClick={() => {
                  invalidate()
                  setMessage("Canceled")
                }}
              >
                <X />
                <span>Cancel</span>
              </Button>
            ) : (
              <Button
                size="sm"
                data-tool-run
                aria-keyshortcuts="Control+Enter Meta+Enter"
                onClick={run}
                aria-label={`Process ${entries.length} images`}
              >
                <Play />
                <span>Process {entries.length}</span>
              </Button>
            )}
            {result && (
              <Button
                size="sm"
                variant="outline"
                aria-label="Download ZIP"
                data-tool-save
                aria-keyshortcuts="Control+s Meta+s"
                onClick={download}
              >
                <Download />
                <span>Download ZIP</span>
              </Button>
            )}
          </>
        )
      }
      inspector={
        entries.length > 0 && (
          <Inspector
            spec={spec}
            name={name}
            open={open}
            setOpen={setOpen}
            visual
            label="Batch settings"
            options={{ ...defaults, ...target?.overrides }}
            summary={
              <div className="grid gap-1 p-3">
                <strong className="break-all">
                  {target ? target.file.name : "All images"}
                </strong>
                <p className="hint">
                  {target
                    ? "Changes here apply to this image."
                    : "These settings apply to the whole queue unless overridden."}
                </p>
                {target && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => select(null)}
                    >
                      Edit batch defaults
                    </Button>
                    {Object.keys(target.overrides).length > 0 && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          invalidate()
                          setEntries(
                            entries.map((e) =>
                              e === target ? { ...e, overrides: {} } : e,
                            ),
                          )
                        }}
                      >
                        Use batch defaults
                      </Button>
                    )}
                  </>
                )}
              </div>
            }
            change={(k, v) => {
              invalidate()
              if (target)
                setEntries(
                  entries.map((e) =>
                    e === target
                      ? { ...e, overrides: { ...e.overrides, [k]: v } }
                      : e,
                  ),
                )
              else setDefaults({ ...defaults, [k]: v })
            }}
          />
        )
      }
    >
      <div
        className="tool-stage min-h-full"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          e.stopPropagation()
          add(Array.from(e.dataTransfer.files))
        }}
        onPaste={(e) => {
          if (e.clipboardData.files.length) {
            e.preventDefault()
            add(Array.from(e.clipboardData.files))
          }
        }}
      >
        <Input
          type="file"
          hidden
          multiple
          ref={picker}
          accept={spec.accept}
          aria-label="Add more images"
          onChange={(e) => {
            add(Array.from(e.target.files ?? []))
            e.target.value = ""
          }}
        />
        {!entries.length ? (
          <FilePicker
            image
            multiple
            title={
              id === "batch-images"
                ? "Drop images to process in bulk"
                : "Drop images here"
            }
            label="Choose batch images"
            description="Select PNG, JPEG, WebP, AVIF, GIF or BMP files. Your images stay on this device."
            accept={spec.accept}
            onFiles={add}
          />
        ) : (
          <section className="panel">
            <div className="panel-title">
              <h2>Image queue</h2>
              <Badge variant="secondary">{entries.length} selected</Badge>
            </div>
            <ol className="grid gap-2">
              {entries.map(({ file, key }, i) => {
                const item = items[i]
                return (
                  <li
                    key={key}
                    className="flex min-w-0 items-center gap-2 rounded-md border p-2"
                  >
                    <Thumbnail file={file} />
                    <div className="min-w-0 grow">
                      <strong className="block truncate">{file.name}</strong>
                      <small className="block break-words">
                        {item?.error ??
                          (item?.output
                            ? `${item.output} · ${item.dimensions} · ${item.bytes} bytes${showSavings ? " · " + byteChange(file.size, item.bytes!) : ""}`
                            : `${file.size} bytes · Queued`)}
                      </small>
                    </div>
                    <Button
                      aria-pressed={key === selected}
                      size="icon-sm"
                      variant="outline"
                      aria-label={"Settings for " + file.name}
                      onClick={() => {
                        select(key)
                        setOpen(true)
                      }}
                    >
                      <Settings2 />
                    </Button>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label={"Remove " + file.name}
                      onClick={() => {
                        invalidate()
                        setEntries(entries.filter((e) => e.key !== key))
                        if (selected === key) select(null)
                      }}
                    >
                      <X />
                    </Button>
                  </li>
                )
              })}
            </ol>
            {result && showSavings && (
              <p role="status">
                The exported images are{" "}
                {byteChange(
                  Number(result.metrics?.["Input bytes"]),
                  Number(result.metrics?.["Output bytes"]),
                )}{" "}
                before ZIP packaging.
              </p>
            )}
            <p className="hint">
              {spec.note} The ZIP includes a report for every file.
            </p>
          </section>
        )}
        <p role="status" className="hint">
          {status}
        </p>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </div>
    </BenchFrame>
  )
}
