"use client"
import { useEffect, useState } from "react"
import Link from "next/link"
import { runTool } from "@/core"
import { BenchFrame } from "../bench-frame"
import { FilePicker } from "../file-picker"
import { Button } from "../ui/button"
import { Checkbox } from "../ui/checkbox"
import {
  Table,
  TableRow,
  TableHead,
  TableHeader,
  TableBody,
  TableCell,
} from "../ui/table"
import { useLocalFile } from "../use-local-file"
import { downloadResult } from "../pdf/use-document"
import { displayBytes } from "./overview"
import { archivePath } from "@/core/engines/archive"
type Entry = {
  name: string
  bytes: number
  compressed: number
  method: number
  modified: string
}
export function ArchivePage({ id }: { id: string }) {
  const local = useLocalFile(id, ".zip,application/zip")
  return (
    <ArchiveContents
      key={local.file ? local.file.name + local.file.lastModified : "empty"}
      id={id}
      local={local}
    />
  )
}
function ArchiveContents({
  id,
  local,
}: {
  id: string
  local: ReturnType<typeof useLocalFile>
}) {
  const { file } = local,
    [entries, list] = useState<Entry[]>([]),
    [selected, select] = useState<number[]>([]),
    [error, fail] = useState(""),
    [busy, working] = useState(false)
  useEffect(() => {
    let active = true
    if (file)
      runTool(id, file, { output: "List" })
        .then((r) => {
          if (active) {
            const items: Entry[] = JSON.parse(String(r.value))
            list(items)
            select(items.map((_, i) => i))
          }
        })
        .catch((e) => {
          if (active) fail(String(e))
        })
    return () => {
      active = false
    }
  }, [id, file])
  async function save(mode: "folder" | "zip" | "individual") {
    if (!file) return
    working(true)
    fail("")
    try {
      const picker = (
        window as Window & {
          showDirectoryPicker?: () => Promise<FileSystemDirectoryHandle>
        }
      ).showDirectoryPicker
      const folder = mode === "folder" ? await picker!.call(window) : undefined
      if (mode === "zip") {
        const r = await runTool(id, file, {
          output: "ZIP",
          entries: JSON.stringify(selected),
        })
        downloadResult(r.value, r.mime, r.filename)
      } else
        for (const i of selected) {
          const r = await runTool(id, file, {
            output: "File",
            entries: JSON.stringify([i]),
          })
          if (folder) {
            let parent = folder
            const parts = archivePath(entries[i].name)
            for (const part of parts.slice(0, -1))
              parent = await parent.getDirectoryHandle(part, { create: true })
            const filename = parts.at(-1)!
            const dot = filename.lastIndexOf(".")
            const stem = dot > 0 ? filename.slice(0, dot) : filename
            const ext = dot > 0 ? filename.slice(dot) : ""
            let target = filename
            for (let suffix = 2; ; suffix++) {
              try {
                await parent.getFileHandle(target)
              } catch (error) {
                if (
                  error instanceof DOMException &&
                  error.name === "NotFoundError"
                )
                  break
                if (!(
                  error instanceof DOMException &&
                  error.name === "TypeMismatchError"
                ))
                  throw error
              }
              target = stem + " (" + suffix + ")" + ext
            }
            const handle = await parent.getFileHandle(target, { create: true })
            const stream = await handle.createWritable()
            await stream.write(r.value)
            await stream.close()
          } else downloadResult(r.value, r.mime, r.filename)
        }
    } catch (e) {
      fail(e instanceof Error ? e.message : "Extraction failed.")
    } finally {
      working(false)
    }
  }
  return (
    <BenchFrame
      id={id}
      status={
        file
          ? `${entries.length} files · ${selected.length} selected`
          : local.hint || "Ready"
      }
      commands={
        file && (
          <>
            <Button disabled={busy} variant="outline" onClick={local.close}>
              Close
            </Button>
            {typeof window !== "undefined" &&
              "showDirectoryPicker" in window && (
                <Button
                  disabled={busy || !selected.length}
                  variant="outline"
                  onClick={() => save("folder")}
                >
                  Save to folder
                </Button>
              )}
            <Button
              disabled={busy || !selected.length}
              variant="outline"
              onClick={() => save("zip")}
            >
              As ZIP
            </Button>
            <Button
              disabled={busy || !selected.length}
              onClick={() => save("individual")}
            >
              Extract ({selected.length})
            </Button>
          </>
        )
      }
    >
      <div className="tool-stage">
        <div className="toolbar">
          <strong>Extract</strong>
          <Link href="/tools/zip-create/">Create</Link>
        </div>
        {!file ? (
          <FilePicker
            label="Open ZIP"
            title="Drop a ZIP archive"
            description="Browse the archive and choose files to extract."
            accept=".zip"
            onFiles={local.load}
          />
        ) : (
          <section className="panel">
            <h2>{file.name}</h2>
            <p>
              {displayBytes(file.size)} compressed ·{" "}
              {displayBytes(entries.reduce((s, e) => s + e.bytes, 0))}{" "}
              uncompressed
            </p>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <Checkbox
                      aria-label="Select all entries"
                      checked={
                        !!entries.length && selected.length === entries.length
                      }
                      onCheckedChange={(v) =>
                        select(v ? entries.map((_, i) => i) : [])
                      }
                    />
                  </TableHead>
                  {["Name", "Size", "Compressed", "Method", "Modified"].map(
                    (v) => (
                      <TableHead key={v}>{v}</TableHead>
                    ),
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((e, i) => (
                  <TableRow key={i}>
                    <TableCell>
                      <Checkbox
                        aria-label={"Select " + e.name}
                        checked={selected.includes(i)}
                        onCheckedChange={(v) =>
                          select((old) =>
                            v ? [...old, i] : old.filter((j) => j !== i),
                          )
                        }
                      />
                    </TableCell>
                    <TableCell>{e.name}</TableCell>
                    <TableCell>{displayBytes(e.bytes)}</TableCell>
                    <TableCell>{displayBytes(e.compressed)}</TableCell>
                    <TableCell>
                      {e.method === 0
                        ? "Stored"
                        : e.method === 8
                          ? "Deflate"
                          : e.method}
                    </TableCell>
                    <TableCell>
                      {new Date(e.modified).toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
    </BenchFrame>
  )
}
