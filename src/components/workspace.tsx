"use client"
import { useEffect, useRef, useState } from "react"
import {
  ArrowLeftRight,
  Download,
  FolderOpen,
  Play,
  Undo2,
  X,
} from "lucide-react"
import { CopyButton } from "./copy-button"
import { rememberFile } from "./use-library"
import { consumeReopenHint } from "@/core/reopen"
import { pageHandoff } from "@/core/handoff"
import { byId } from "@/catalog"
import { Inspector } from "./inspector"
import { FilePicker, Shortcut } from "./file-picker"
import { Badge } from "./ui/badge"
import { Alert, AlertDescription } from "./ui/alert"
import { VisualStage } from "./visual-stage"
import { BenchFrame } from "./bench-frame"
import { describeTool } from "@/core/manifest"
import type { Options, Result, Option } from "@/core/types"
import { Button } from "./ui/button"
import { Input } from "./ui/input"
import { Textarea } from "./ui/textarea"
function useUrl(blob?: Blob) {
  const [url, setUrl] = useState("")
  useEffect(() => {
    if (!blob) {
      setUrl("")
      return
    }
    const u = URL.createObjectURL(blob)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [blob])
  return url
}
export function Workspace({ id }: { id: string }) {
  const [reopen, setReopen] = useState("")
  const spec = describeTool(id)
  const defaults = () =>
    Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])) as Options
  const visual = !!spec.browser
  const [sourceSize, setSourceSize] = useState<{ w: number; h: number } | null>(
    null,
  )
  const isFile = spec.input === "file" || spec.input === "files"
  const [inspector, setInspector] = useState(!isFile),
    [text, setText] = useState(""),
    [files, setFiles] = useState<File[]>([]),
    [file, setFile] = useState<File | null>(null),
    [options, setOptions] = useState<Options>(() =>
      Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
    ),
    [result, setResult] = useState<Result | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState("")
  const editor = useRef<HTMLTextAreaElement>(null)
  const picker = useRef<HTMLInputElement>(null)
  const [sourceName, setSourceName] = useState("")
  const [prior, setPrior] = useState<{ text: string; name: string } | null>(
    null,
  )
  const openLabel = !isFile
    ? "Open file"
    : spec.input === "files"
      ? "Add files"
      : "Replace file"
  const worker = useRef<Worker | null>(null),
    fileRead = useRef(0)
  useEffect(
    () => () => {
      worker.current?.terminate()
      fileRead.current++
    },
    [],
  )
  useEffect(() => {
    if (!isFile && matchMedia("(max-width:760px)").matches) setInspector(false)
  }, [isFile])
  const sourceUrl = useUrl(spec.browser ? (file ?? undefined) : undefined)
  useEffect(() => {
    if (!sourceUrl) return
    const image = new Image()
    let active = true
    image.onload = () => {
      if (!active) return
      const w = image.naturalWidth,
        h = image.naturalHeight
      setSourceSize({ w, h })
      if (id === "image-resize")
        setOptions((o) => ({
          ...o,
          width: Math.min(w, 8192),
          height: Math.min(h, 8192),
          ...(w > 8192 || h > 8192 ? { mode: "Percentage", percent: 100 } : {}),
        }))
    }
    image.src = sourceUrl
    return () => {
      active = false
    }
  }, [sourceUrl, id])
  const outputUrl = useUrl(
    result?.value instanceof Blob ? result.value : undefined,
  )
  function reset(keepPreview = false) {
    worker.current?.terminate()
    worker.current = null
    setBusy(keepPreview)
    if (!keepPreview) setResult(null)
    setError("")
    setNotice("")
  }
  function replaceSource(value: string, name = "", restoring = false) {
    fileRead.current++
    reset()
    setReopen("")
    setPrior(restoring || !text ? null : { text, name: sourceName })
    setText(value)
    setSourceName(name)
    editor.current?.focus()
  }
  function change(k: string, v: Option) {
    reset(visual)
    setOptions({ ...options, [k]: v })
  }
  async function load(f?: File) {
    if (!f) return
    reset()
    const ticket = ++fileRead.current
    if (spec.input === "file") {
      setSourceSize(null)
      if (visual)
        setOptions({
          ...defaults(),
          ...(id === "image-compress" ? { format: "JPEG" } : {}),
          ...(id === "image-resize"
            ? {
                mode: "Pixels",
                format:
                  /image\/(png|jpeg|webp)$/.test(f.type) ||
                  /\.(png|jpe?g|webp)$/i.test(f.name)
                    ? "Same"
                    : "PNG",
                quality: 90,
              }
            : {}),
        })
      setFile(f)
      setInspector(!matchMedia("(max-width:760px)").matches)
      return
    }
    try {
      if (f.size > 8_000_000) throw new Error("Text file exceeds 8 MB")
      const s = await f.text()
      if (ticket === fileRead.current) replaceSource(s, f.name)
    } catch (e) {
      if (ticket === fileRead.current) setError(String(e))
    }
  }
  function loadFiles(list: FileList | File[] | null) {
    if (spec.input === "none") return
    if (!list?.length) return
    for (const f of spec.input === "files" ? Array.from(list) : [list[0]])
      void rememberFile(f, id)
    setReopen("")
    if (spec.input === "files") {
      reset()
      setFiles((prev) => [...prev, ...Array.from(list)])
      setInspector(!matchMedia("(max-width:760px)").matches)
    } else void load(list[0])
  }
  useEffect(() => {
    const consume = () => {
      loadFiles(pageHandoff.take(id))
      const hint = consumeReopenHint(id)
      if (hint) {
        // A metadata-only reopen must never leave another file on the canvas.
        fileRead.current++
        reset()
        setFile(null)
        setFiles([])
        setText("")
        setPrior(null)
        setSourceName("")
        setSourceSize(null)
        setInspector(!isFile && !matchMedia("(max-width:760px)").matches)
        setReopen(hint)
      }
    }
    const frame = requestAnimationFrame(consume)
    window.addEventListener("local-toolkit-open-files", consume)
    return () => {
      window.removeEventListener("local-toolkit-open-files", consume)
      cancelAnimationFrame(frame)
    }
  }, [id])
  function moveFile(i: number, by: number) {
    reset()
    setFiles((prev) => {
      const copy = [...prev]
      ;[copy[i], copy[i + by]] = [copy[i + by], copy[i]]
      return copy
    })
  }
  function run() {
    reset(visual)
    const input =
      spec.input === "files" ? files : spec.input === "file" ? file : text
    if (input === null) return
    try {
      const w = new Worker(new URL("../core/worker.ts", import.meta.url))
      worker.current = w
      setBusy(true)
      function end() {
        w.terminate()
        worker.current = null
        setBusy(false)
      }
      w.onmessage = ({ data }) => {
        if (worker.current !== w) return
        end()
        if (data.ok) setResult(data.result)
        else setError(data.error)
      }
      w.onerror = () => {
        if (worker.current === w) {
          end()
          setError(
            "The processing worker could not finish. Try a smaller input.",
          )
        }
      }
      w.postMessage({ id, input, options })
    } catch (e) {
      reset()
      setError(String(e))
    }
  }
  useEffect(() => {
    if (!visual || !file) return
    const timer = setTimeout(run, 140)
    return () => clearTimeout(timer)
  }, [visual, file, options])
  function download() {
    if (!result) return
    const u = URL.createObjectURL(
      result.value instanceof Blob
        ? result.value
        : new Blob([result.value], { type: result.mime }),
    )
    const a = document.createElement("a")
    a.href = u
    a.download = result.filename
    a.click()
    setTimeout(() => URL.revokeObjectURL(u), 1000)
  }
  const hasFile = !!file || files.length > 0,
    hasInspector = spec.fields.length > 0 && (!isFile || hasFile)
  if (visual)
    return (
      <VisualStage
        reopen={reopen}
        id={id}
        spec={spec}
        file={file}
        source={sourceUrl}
        output={outputUrl}
        sourceSize={sourceSize}
        patch={(values) => {
          reset(true)
          setOptions((o) => ({ ...o, ...values }))
        }}
        options={options}
        change={change}
        result={result}
        busy={busy}
        error={error}
        load={loadFiles}
        clear={() => {
          reset()
          setFile(null)
          setSourceSize(null)
          setInspector(false)
        }}
        download={download}
        open={inspector}
        setOpen={setInspector}
      />
    )
  return (
    <BenchFrame
      id={id}
      status={
        busy
          ? "Processing…"
          : error
            ? "Check input"
            : result
              ? "Result ready"
              : "Ready"
      }
      inspector={
        hasInspector ? (
          <Inspector
            spec={spec}
            name={byId.get(id)?.name ?? id}
            options={options}
            change={change}
            open={inspector}
            setOpen={setInspector}
          />
        ) : undefined
      }
    >
      <div className="tool-stage work-panels" data-text={spec.input === "text"}>
        {reopen && (
          <p className="reopen-note" role="status">
            Choose {reopen} again to continue.
          </p>
        )}
        <section
          className="panel"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            if (spec.input === "none" || !e.dataTransfer.files.length) return
            e.preventDefault()
            loadFiles(e.dataTransfer.files)
          }}
          onPaste={(e) => {
            const pasted = e.clipboardData.files[0]
            if (pasted && spec.input !== "none") {
              e.preventDefault()
              loadFiles(e.clipboardData.files)
            }
          }}
        >
          <div className="panel-title">
            <h2>
              {isFile
                ? hasFile
                  ? "Source files"
                  : "Open a file"
                : spec.input === "none"
                  ? "Generate"
                  : "Input"}
            </h2>
            <div className="work-actions">
              {spec.example && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => replaceSource(spec.example!)}
                >
                  Use example
                </Button>
              )}
              {(spec.input === "text" || (isFile && hasFile)) && (
                <>
                  <Input
                    ref={picker}
                    hidden
                    type="file"
                    aria-label={hasFile ? openLabel : "Open a local file"}
                    accept={spec.accept || undefined}
                    multiple={spec.input === "files"}
                    onChange={(e) => {
                      loadFiles(e.target.files)
                      e.target.value = ""
                    }}
                  />
                  <Button
                    data-choose-files={isFile || undefined}
                    size="sm"
                    variant="outline"
                    onClick={() => picker.current?.click()}
                  >
                    <FolderOpen data-icon="inline-start" />
                    {openLabel}
                  </Button>
                </>
              )}
              {file && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Remove file"
                  title="Remove file"
                  onClick={() => {
                    reset()
                    setFile(null)
                    setInspector(false)
                  }}
                >
                  <X />
                </Button>
              )}
            </div>
          </div>
          {isFile && !hasFile && (
            <FilePicker
              label="Open a local file"
              title={
                spec.input === "files"
                  ? "Drop your files here"
                  : "Drop a file here"
              }
              description="Choose a local file to get started."
              accept={spec.accept}
              multiple={spec.input === "files"}
              onFiles={loadFiles}
            />
          )}
          {isFile && hasFile && (
            <p className="truncate text-sm font-medium">
              {file?.name ?? files.length + " files selected"}
            </p>
          )}
          {spec.input === "files" && (
            <ol className="file-list">
              {files.map((f, i) => (
                <li key={i}>
                  <span>
                    {i + 1}. {f.name}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    type="button"
                    disabled={i === 0}
                    onClick={() => moveFile(i, -1)}
                    aria-label={"Move " + f.name + " up"}
                  >
                    ↑
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    type="button"
                    disabled={i === files.length - 1}
                    onClick={() => moveFile(i, 1)}
                    aria-label={"Move " + f.name + " down"}
                  >
                    ↓
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    type="button"
                    onClick={() => {
                      reset()
                      setFiles(files.filter((_, n) => i !== n))
                    }}
                    aria-label={"Remove " + f.name}
                  >
                    ×
                  </Button>
                </li>
              ))}
            </ol>
          )}
          {spec.input === "text" && (
            <>
              <Textarea
                ref={editor}
                aria-label="Source text"
                aria-invalid={!!error}
                aria-describedby={error ? "result-error" : undefined}
                className="work-source"
                spellCheck={false}
                rows={10}
                value={text}
                onChange={(e) => {
                  reset()
                  fileRead.current++
                  setPrior(null)
                  setReopen("")
                  setText(e.target.value)
                }}
                placeholder="Type, paste or drop a text file here"
              />
              <div className="work-info">
                <span className="truncate" title={sourceName}>
                  {sourceName}
                </span>
                <span className="shrink-0">
                  {text.length.toLocaleString("en-US")}{" "}
                  {text.length === 1 ? "character" : "characters"}
                </span>
              </div>
            </>
          )}
          {spec.note && <p className="hint">{spec.note}</p>}
          <div className="toolbar">
            <Button
              disabled={busy || (isFile && !hasFile)}
              data-tool-run
              aria-label="Run tool"
              aria-keyshortcuts="Control+Enter Meta+Enter"
              onClick={run}
            >
              <Play data-icon="inline-start" />
              Run tool <Shortcut letter="Enter" />
            </Button>
            {spec.input === "text" && !busy && (
              <div className="work-actions ml-auto">
                {prior && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => replaceSource(prior.text, prior.name, true)}
                  >
                    <Undo2 data-icon="inline-start" />
                    Undo
                  </Button>
                )}
                {!!text && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => replaceSource("")}
                  >
                    <X data-icon="inline-start" />
                    Clear
                  </Button>
                )}
              </div>
            )}
            {busy && (
              <Button
                variant="outline"
                onClick={() => {
                  reset()
                  setNotice("Canceled")
                }}
              >
                Cancel
              </Button>
            )}
          </div>
        </section>
        {(!isFile || hasFile) && (
          <section
            className="panel output"
            aria-label="Result"
            aria-busy={busy}
          >
            <div className="panel-title">
              <h2>Result</h2>
              {result ? (
                <div className="work-actions">
                  {typeof result.value === "string" && (
                    <CopyButton text={result.value} label="Copy" result />
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy || !!error}
                    data-tool-save
                    aria-keyshortcuts="Control+s Meta+s"
                    title="Download (Ctrl or ⌘ S)"
                    onClick={download}
                  >
                    <Download data-icon="inline-start" />
                    Download
                  </Button>
                </div>
              ) : (
                <Badge
                  variant={error ? "destructive" : "secondary"}
                  aria-live="polite"
                >
                  {busy ? "Processing" : error ? "Check input" : "Waiting"}
                </Badge>
              )}
            </div>
            {error && (
              <Alert variant="destructive" id="result-error">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            {!result && !error && (
              <p className="hint work-empty">
                {busy ? "Processing…" : "Run the tool to see your result here."}
              </p>
            )}
            {result && (
              <>
                <span role="status" className="sr-only">
                  Result ready
                </span>
                {typeof result.value === "string" ? (
                  <pre
                    data-testid="result"
                    tabIndex={0}
                    aria-label="Output text"
                    onKeyDown={(e) => {
                      if (
                        (e.ctrlKey || e.metaKey) &&
                        e.key.toLowerCase() === "a"
                      ) {
                        e.preventDefault()
                        window
                          .getSelection()
                          ?.selectAllChildren(e.currentTarget)
                      }
                    }}
                  >
                    {result.value}
                  </pre>
                ) : outputUrl && result.mime.startsWith("audio/") ? (
                  <audio
                    controls
                    preload="metadata"
                    aria-label="Generated audio"
                    src={outputUrl}
                  />
                ) : outputUrl && result.mime.startsWith("image/") ? (
                  <img
                    className="result-image"
                    alt="Processed result"
                    src={outputUrl}
                  />
                ) : null}
                {result.metrics && (
                  <dl>
                    {Object.entries(result.metrics).map(([k, v]) => (
                      <div key={k}>
                        <dt>{k}</dt>
                        <dd>{v}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {spec.input === "text" &&
                  typeof result.value === "string" &&
                  result.value !== text && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="mt-2"
                      onClick={() => replaceSource(String(result.value))}
                    >
                      <ArrowLeftRight data-icon="inline-start" />
                      Use result as input
                    </Button>
                  )}
              </>
            )}
            <p role="status">{notice}</p>
          </section>
        )}
      </div>
    </BenchFrame>
  )
}
