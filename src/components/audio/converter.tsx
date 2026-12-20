"use client"
import Link from "next/link"
import { useRef, useState } from "react"
import {
  ArrowRight,
  AudioLines,
  Download,
  FileAudio,
  FolderPlus,
  LoaderCircle,
  Upload,
  X,
} from "lucide-react"
import { describeTool } from "@/core"
import {
  audioPairs,
  convertedName,
  converterAccept,
} from "@/core/engines/audio-fx-specs"
import { BenchFrame } from "../bench-frame"
import { Button } from "../ui/button"
import { fileSize } from "../library-views"
import { ConverterSettings } from "./converter-settings"
import { ConverterPlayer } from "./converter-player"
import { downloadBatch, useConversions } from "./use-conversions"

function SoundWave() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 900 110"
      preserveAspectRatio="none"
      className="mb-4 h-24 w-full"
    >
      {Array.from({ length: 150 }, (_, i) => {
        const x = (i - 74.5) / 75
        const h = Math.round(
          3 +
            101 *
              (1 - Math.abs(x)) *
              (0.2 + 0.8 * Math.cos(11 * x) ** 2) *
              (0.28 + 0.72 * Math.cos(121 * x) ** 2),
        )
        return (
          <rect
            key={i}
            x={6 * i}
            y={(110 - h) / 2}
            width={3.5}
            height={h}
            rx={2}
            fill="#5eead4"
            opacity={1 - Math.abs(x) * 0.94}
          />
        )
      })}
    </svg>
  )
}

function Shortcuts({ id }: { id: string }) {
  const pair = audioPairs.find((item) => item.id === id)
  const links = pair
    ? audioPairs.filter(
        (item) =>
          (item.from === pair.from && item.id !== id) ||
          (item.from === pair.to && item.to === pair.from),
      )
    : [
        "wav-to-mp3",
        "mp3-to-wav",
        "flac-to-mp3",
        "m4a-to-mp3",
        "ogg-to-wav",
        "wav-to-flac",
      ].map((key) => audioPairs.find((item) => item.id === key)!)
  return (
    <section className="space-y-3">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <AudioLines className="size-4" />
        {pair ? "Related conversions" : "Popular conversions"}
      </h2>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-3">
        {links.map(({ id, from, to }) => (
          <Link
            key={id}
            href={"/tools/" + id + "/"}
            className="flex items-center justify-center gap-3 rounded-xl border bg-card p-4 text-sm font-medium hover:bg-muted"
          >
            {from}
            <ArrowRight
              aria-label="to"
              className="size-4 text-muted-foreground"
            />
            {to}
          </Link>
        ))}
      </div>
    </section>
  )
}

export function AudioConverter({ id }: { id: string }) {
  const input = useRef<HTMLInputElement>(null)
  const initial = Object.fromEntries(
    describeTool(id).fields.map((f) => [f.key, f.initial]),
  )
  const queue = useConversions(id, initial)
  const { files, index, options, jobs, next, ready } = queue
  const file = files[index],
    job = jobs.get(file),
    format = String(options.format)
  const [packing, setPacking] = useState(false),
    [zipError, setZipError] = useState(""),
    [drag, setDrag] = useState(false)
  const pair = audioPairs.find((item) => item.id === id)
  async function saveAll() {
    setPacking(true)
    setZipError("")
    try {
      await downloadBatch(ready)
    } catch {
      setZipError("Could not create the ZIP. Save individual files instead.")
    } finally {
      setPacking(false)
    }
  }
  return (
    <BenchFrame
      id={id}
      status={
        files.length
          ? ready.length +
            " of " +
            files.length +
            " ready" +
            (next ? " · Converting…" : "")
          : "Ready to convert"
      }
    >
      <div
        className="@container grid grid-cols-1 gap-6 p-3 sm:p-6"
        onDragOver={(e) => {
          e.preventDefault()
          e.stopPropagation()
          setDrag(true)
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null))
            setDrag(false)
        }}
        onDrop={(e) => {
          e.preventDefault()
          e.stopPropagation()
          setDrag(false)
          queue.add([...e.dataTransfer.files])
        }}
      >
        <input
          ref={input}
          type="file"
          hidden
          multiple
          aria-label="Open local audio"
          accept={converterAccept}
          onChange={(e) => {
            queue.add([...(e.target.files || [])])
            e.target.value = ""
          }}
        />
        {(queue.error || queue.hint || zipError) && (
          <p role="alert" className="text-sm">
            {queue.error || queue.hint || zipError}
          </p>
        )}
        <div className="grid gap-4 @2xl:grid-cols-[minmax(0,1fr)_clamp(20rem,28%,25rem)]">
          <section
            data-drag={drag}
            className="flex min-h-80 min-w-0 flex-col items-center justify-center rounded-2xl bg-[radial-gradient(ellipse_at_50%_38%,#16454d,#111c2c_75%)] px-5 py-8 text-center text-white data-[drag=true]:ring-2 data-[drag=true]:ring-teal-400 sm:px-8"
          >
            {!file ? (
              <>
                <SoundWave />
                <h2 className="mb-2 text-2xl font-semibold tracking-tight">
                  {drag
                    ? "Release to convert"
                    : pair
                      ? "Drop " + pair.from + " files here"
                      : "Drop audio files here"}
                </h2>
                <p className="text-sm text-slate-300">
                  Convert one file or a batch to {format}. You can also extract
                  audio from video.
                </p>
                <Button
                  data-choose-files
                  className="mt-6 h-12 rounded-full bg-teal-300 px-6 text-base font-semibold text-slate-950 hover:bg-teal-200"
                  onClick={() => input.current?.click()}
                >
                  <Upload className="size-5" />
                  Choose files
                </Button>
                <p className="mt-4 text-xs text-slate-300">
                  Up to 100 files · 96 MiB total
                </p>
              </>
            ) : !job ? (
              <>
                <LoaderCircle className="mb-4 size-7 animate-spin text-teal-300" />
                <p className="w-full truncate">
                  {next === file ? "Converting" : "Queued"} · {file.name}
                </p>
              </>
            ) : "error" in job ? (
              <>
                <FileAudio className="mb-4 size-8" />
                <p role="alert">{job.error}</p>
                <Button className="mt-4" onClick={() => queue.remove(index)}>
                  Remove file
                </Button>
              </>
            ) : (
              <ConverterPlayer
                key={index}
                file={file}
                result={job}
                format={format}
                name={convertedName(file.name, options)}
              />
            )}
          </section>
          <ConverterSettings
            id={id}
            initial={initial}
            options={options}
            change={queue.change}
          />
        </div>
        {!files.length ? (
          <Shortcuts id={id} />
        ) : (
          <section className="rounded-2xl border text-sm">
            <header className="flex flex-wrap items-center gap-2 p-3 sm:px-5">
              <h2 className="mr-auto flex items-center gap-2 font-semibold">
                <AudioLines className="size-4" />
                Files ({files.length})
              </h2>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  queue.clear()
                  setZipError("")
                }}
              >
                Clear
              </Button>
              <Button
                size="sm"
                data-choose-files
                variant="outline"
                onClick={() => input.current?.click()}
              >
                <FolderPlus />
                Add files
              </Button>
              {files.length > 1 && (
                <Button
                  size="sm"
                  disabled={!!next || !ready.length || packing}
                  onClick={saveAll}
                >
                  <Download />
                  {packing
                    ? "Packing…"
                    : ready.length === files.length || next
                      ? "Download all (ZIP)"
                      : "Download ready (" + ready.length + ")"}
                </Button>
              )}
            </header>
            {files.map((item, i) => {
              const result = jobs.get(item)
              return (
                <div
                  key={i}
                  data-selected={index === i}
                  className="flex items-center gap-2 border-t pr-3 data-[selected=true]:bg-muted/60"
                >
                  <button
                    type="button"
                    aria-pressed={index === i}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 p-4 text-left sm:pl-5"
                    onClick={() => queue.select(i)}
                  >
                    <FileAudio className="size-5 shrink-0 text-muted-foreground" />
                    <span className="min-w-0 flex-1">
                      <span
                        className="block truncate font-medium"
                        title={item.name}
                      >
                        {item.name}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {fileSize(item.size)}
                      </span>
                    </span>
                    <span className="text-xs">
                      {result
                        ? "error" in result
                          ? "Failed"
                          : format + " · " + fileSize(result.blob.size)
                        : next === item
                          ? "Converting…"
                          : "Queued"}
                    </span>
                  </button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={"Remove " + item.name}
                    onClick={() => queue.remove(i)}
                  >
                    <X />
                  </Button>
                </div>
              )
            })}
          </section>
        )}
      </div>
    </BenchFrame>
  )
}
