"use client"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowUpRight, ClipboardPaste, FolderOpen } from "lucide-react"
import { byId } from "@/catalog"
import { pageHandoff, suggestTools } from "@/core/handoff"
import { recognizeFiles } from "@/core/recognize"
import { Button } from "./ui/button"
import { Badge } from "./ui/badge"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "./ui/card"
import { NativeSelect, NativeSelectOption } from "./ui/native-select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "./ui/dialog"
import { FilePicker, Shortcut } from "./file-picker"
const blank: File[] = []
export function Drop({
  initial = blank,
  onLaunch,
}: {
  initial?: File[]
  onLaunch?: () => void
}) {
  const router = useRouter(),
    [files, setFiles] = useState<File[]>(initial),
    [ids, setIds] = useState<string[]>([]),
    [tool, setTool] = useState(""),
    [message, setMessage] = useState(""),
    [thumb, setThumb] = useState("")
  useEffect(() => {
    let active = true,
      url = ""
    setIds([])
    setTool("")
    setThumb("")
    if (files.length) {
      recognizeFiles(files)
        .then((kinds) => {
          if (!active) return
          const matches = suggestTools(kinds)
          setIds(matches)
          setTool(matches[0] ?? "")
          if (
            files.length === 1 &&
            /^image\/(png|jpeg|webp|gif|bmp|avif)$/.test(kinds[0].type)
          ) {
            url = URL.createObjectURL(files[0])
            setThumb(url)
          }
        })
        .catch(() => {
          if (active) {
            const matches = suggestTools(files)
            setIds(matches)
            setTool(matches[0] ?? "")
          }
        })
    }
    return () => {
      active = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [files])
  function choose(next: File[]) {
    setFiles(next)
    setMessage("")
  }
  async function paste() {
    try {
      const incoming: File[] = []
      for (const item of await navigator.clipboard.read()) {
        const mime =
          item.types.find((t) => t.startsWith("image/")) ??
          item.types.find((t) => t === "text/plain")
        if (mime)
          incoming.push(
            new File(
              [await item.getType(mime)],
              "clipboard." +
                (mime === "text/plain" ? "txt" : mime.split("/")[1]),
              { type: mime },
            ),
          )
      }
      if (incoming.length) choose(incoming)
      else setMessage("No supported text or image found on the clipboard.")
    } catch {
      setMessage(
        "Clipboard access is unavailable. Paste here or choose a file.",
      )
    }
  }
  function launch(id: string) {
    pageHandoff.put(id, files)
    onLaunch?.()
    const path = "/tools/" + id + "/"
    if (location.pathname.replace(/\/?$/, "/") === path)
      window.dispatchEvent(new Event("local-toolkit-open-files"))
    else router.push(path)
    choose([])
  }
  return (
    <section
      aria-label="Open local files"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        e.stopPropagation()
        if (e.dataTransfer.files.length) choose([...e.dataTransfer.files])
      }}
      onPaste={(e) => {
        const list = [...e.clipboardData.files],
          text = e.clipboardData.getData("text/plain")
        if (list.length || text) {
          e.preventDefault()
          choose(
            list.length
              ? list
              : [new File([text], "clipboard.txt", { type: "text/plain" })],
          )
        }
      }}
    >
      {!files.length ? (
        <FilePicker
          label="Choose local files"
          title="Start with a file"
          description="Drop any file here to see tools that can open it. Everything stays on this device."
          multiple
          onFiles={choose}
        >
          <Button type="button" variant="ghost" onClick={paste}>
            <ClipboardPaste data-icon="inline-start" />
            Paste
          </Button>
        </FilePicker>
      ) : (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              {thumb && (
                <img
                  src={thumb}
                  alt="Selected file preview"
                  className="size-14 rounded-md object-contain"
                />
              )}
              <div className="min-w-0">
                <CardTitle className="break-all">
                  {files.length === 1
                    ? files[0].name
                    : files.length + " files selected"}
                </CardTitle>
                <CardDescription>
                  {files.reduce((n, f) => n + f.size, 0).toLocaleString()} bytes
                  · Local files
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-3">
            <div className="flex items-center gap-2">
              <h3>Suggested tools</h3>
              <Badge variant="secondary">{ids.length}</Badge>
            </div>
            {ids.length ? (
              <>
                <div className="flex flex-wrap gap-2">
                  {ids.slice(0, 4).map((id) => (
                    <Button
                      key={id}
                      variant="outline"
                      onClick={() => launch(id)}
                    >
                      {byId.get(id)?.name}
                      <ArrowUpRight data-icon="inline-end" />
                    </Button>
                  ))}
                </div>
                <label className="field">
                  All compatible tools
                  <NativeSelect
                    className="w-full"
                    value={tool}
                    onChange={(e) => setTool(e.target.value)}
                  >
                    {ids.map((id) => (
                      <NativeSelectOption key={id} value={id}>
                        {byId.get(id)?.name}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </label>
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => launch(tool)}>Open tool</Button>
                  <Button variant="ghost" onClick={() => choose([])}>
                    Clear selection
                  </Button>
                </div>
              </>
            ) : (
              <p role="status">Checking file types…</p>
            )}
          </CardContent>
        </Card>
      )}
      <p role="status">{message}</p>
    </section>
  )
}
export function GlobalUpload() {
  const [open, setOpen] = useState(false),
    [seed, setSeed] = useState<{ files: File[] }>({ files: [] }),
    [revision, setRevision] = useState(0)
  useEffect(() => {
    function show(files: File[]) {
      setSeed({ files })
      setRevision((r) => r + 1)
      setOpen(true)
    }
    function drag(e: DragEvent) {
      if (e.dataTransfer?.types.includes("Files")) e.preventDefault()
    }
    function drop(e: DragEvent) {
      if (!e.defaultPrevented && e.dataTransfer?.files.length) {
        e.preventDefault()
        show([...e.dataTransfer.files])
      }
    }
    function paste(e: ClipboardEvent) {
      if (!e.defaultPrevented && e.clipboardData?.files.length) {
        e.preventDefault()
        show([...e.clipboardData.files])
      }
    }
    function key(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "o") {
        e.preventDefault()
        show([])
      }
    }
    const openBlank = () => show([])
    window.addEventListener("toolkit-global-upload", openBlank)
    window.addEventListener("dragover", drag)
    window.addEventListener("drop", drop)
    window.addEventListener("paste", paste)
    window.addEventListener("keydown", key)
    return () => {
      window.removeEventListener("toolkit-global-upload", openBlank)
      window.removeEventListener("dragover", drag)
      window.removeEventListener("drop", drop)
      window.removeEventListener("paste", paste)
      window.removeEventListener("keydown", key)
    }
  }, [])
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v)
        if (!v) setSeed({ files: [] })
      }}
    >
      <DialogTrigger
        render={<Button variant="outline" aria-label="Open files" />}
      >
        <FolderOpen data-icon="inline-start" />
        <span>Open files</span>
        <Shortcut letter="O" />
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Open files</DialogTitle>
          <DialogDescription>
            Choose local files to find a compatible tool.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <Drop
            key={revision}
            initial={seed.files}
            onLaunch={() => {
              setOpen(false)
              setSeed({ files: [] })
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
