import { useRef, useState } from "react"
import {
  AudioLines,
  Download,
  FileArchive,
  Images,
  LockKeyhole,
  Trash2,
  Video,
} from "lucide-react"
import type { Result } from "@/core"
import { audioClock } from "@/core/engines/pcm"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { downloadResult } from "../pdf/use-document"
import { MediaError } from "../video/use-video"
import { useObjectUrl } from "../use-image-job"
import { VoicePlayer } from "./voice-player"

type Take = { id: number; name: string; original: Result; result: Result }
function baseName(t: Take) {
  return (
    t.name.trim().replace(/[\\/:*?"<>|]/g, "-") ||
    (t.result.mime.startsWith("image/") ? "Photo " : "Recording ") + t.id
  )
}
function extension(t: Take) {
  return t.result.filename.split(".").pop()!
}

export function useTakes() {
  const [items, setItems] = useState<Take[]>([]),
    next = useRef(0),
    list = useRef<HTMLElement>(null)
  function add(result: Result) {
    const id = ++next.current
    const name =
      (result.mime.startsWith("image/") ? "Photo " : "Recording ") + id
    setItems((prev) => [{ id, name, original: result, result }, ...prev])
  }
  function pause(except?: HTMLMediaElement) {
    list.current
      ?.querySelectorAll<HTMLMediaElement>("audio, video")
      .forEach((el) => {
        if (el !== except) el.pause()
      })
  }
  function update(id: number, changes: Partial<Pick<Take, "result" | "name">>) {
    setItems((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...changes } : t)),
    )
  }
  function discard(id: number) {
    setItems((prev) => prev.filter((t) => t.id !== id))
  }
  return { items, add, list, pause, update, discard }
}

export function Takes({
  takes,
  mode,
  locked,
}: {
  takes: ReturnType<typeof useTakes>
  mode: string
  locked: boolean
}) {
  const [packing, setPacking] = useState(false),
    [error, setError] = useState(""),
    photo = mode === "Photo",
    voice = mode === "Voice",
    Icon = photo ? Images : voice ? AudioLines : Video
  async function downloadAll() {
    setPacking(true)
    setError("")
    try {
      const { ZipWriter, BlobWriter, BlobReader } =
        await import("@zip.js/zip.js")
      const writer = new ZipWriter(new BlobWriter("application/zip"), {
        useWebWorkers: false,
      })
      const names = new Set<string>()
      for (const t of takes.items) {
        const base = baseName(t),
          ext = extension(t)
        let filename = base + "." + ext
        for (let i = 2; names.has(filename.toLowerCase()); i++)
          filename = base + " (" + i + ")." + ext
        names.add(filename.toLowerCase())
        await writer.add(filename, new BlobReader(t.result.value as Blob), {
          level: 0,
        })
      }
      const zip = await writer.close()
      downloadResult(
        zip,
        zip.type,
        mode.toLowerCase() + (photo ? "s" : "-recordings") + ".zip",
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create ZIP.")
    } finally {
      setPacking(false)
    }
  }
  return (
    <section
      ref={takes.list}
      className="min-w-0 rounded-2xl border bg-card"
      onPlayCapture={(e) => takes.pause(e.target as HTMLMediaElement)}
    >
      <header className="flex flex-wrap items-center gap-3 border-b px-4 py-3 sm:px-5">
        <h2 className="mr-auto flex items-center gap-2 text-sm font-semibold">
          <Icon size={18} />
          {photo ? "Photos" : "Recordings"}
          <span className="rounded-md bg-muted px-2 text-xs leading-5">
            {takes.items.length}
          </span>
        </h2>
        <p className="order-last flex items-center gap-1.5 text-xs text-muted-foreground sm:order-none">
          <LockKeyhole size={13} />
          Download to keep before leaving this page.
        </p>
        {takes.items.length > 0 && (
          <Button
            size="sm"
            variant="outline"
            disabled={packing}
            onClick={() => void downloadAll()}
            title="Download all as ZIP"
          >
            <FileArchive />
            {packing ? "Creating ZIP…" : "Download all"}
          </Button>
        )}
      </header>
      <MediaError error={error} />
      {!takes.items.length ? (
        <p className="p-8 text-center text-sm text-muted-foreground">
          Your {photo ? "photos" : "recordings"} will appear here.
        </p>
      ) : (
        <div
          className={
            voice
              ? "divide-y"
              : "grid grid-cols-[repeat(auto-fill,minmax(min(100%,22rem),1fr))] gap-4 p-4"
          }
        >
          {takes.items.map((t) => (
            <TakeRow key={t.id} t={t} takes={takes} locked={locked} />
          ))}
        </div>
      )}
    </section>
  )
}
function TakeRow({
  t,
  takes,
  locked,
}: {
  t: Take
  takes: ReturnType<typeof useTakes>
  locked: boolean
}) {
  const { result: r, id } = t,
    blob = r.value as Blob,
    url = useObjectUrl(blob),
    name = baseName(t),
    ext = extension(t),
    voice = r.mime.startsWith("audio/"),
    photo = r.mime.startsWith("image/"),
    trimmed = t.original !== r
  const actions = (
    <>
      <Button
        size="sm"
        onClick={() => downloadResult(blob, r.mime, name + "." + ext)}
      >
        <Download />
        {photo ? "PNG" : "Download " + ext.toUpperCase()}
      </Button>
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label="Discard"
        title="Discard"
        onClick={() => takes.discard(id)}
      >
        <Trash2 />
      </Button>
    </>
  )
  const title = (
    <div className="flex flex-wrap items-center gap-2">
      <Input
        className="w-40 max-w-full font-medium"
        aria-label={"Rename " + (photo ? "Photo " : "Recording ") + id}
        value={t.name}
        maxLength={120}
        onChange={(e) => takes.update(id, { name: e.target.value })}
        onBlur={() => takes.update(id, { name })}
      />
      <span className="text-xs text-muted-foreground">
        {photo
          ? r.metrics?.Width + " × " + r.metrics?.Height
          : audioClock(Number(r.metrics?.Duration || 0))}{" "}
        ·{" "}
        {blob.size < 1048576
          ? (blob.size / 1024).toFixed(1) + " KB"
          : (blob.size / 1048576).toFixed(1) + " MB"}
      </span>
    </div>
  )
  return voice ? (
    <VoicePlayer
      key={url}
      url={url}
      result={r}
      name={name}
      title={title}
      actions={actions}
      locked={locked}
      trimmed={trimmed}
      replace={(result) => takes.update(id, { result: result ?? t.original })}
    />
  ) : (
    <article className="grid min-w-0 content-start gap-3">
      {url &&
        (photo ? (
          <img
            src={url}
            alt={name}
            className="aspect-video w-full rounded-xl bg-black object-contain"
          />
        ) : (
          <video
            src={url}
            aria-label={name}
            className="aspect-video w-full rounded-xl bg-black"
            controls={!locked}
            playsInline
            preload="metadata"
          />
        ))}
      {title}
      <div className="flex gap-2">{actions}</div>
    </article>
  )
}
