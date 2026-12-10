"use client"
import { useRef, useState } from "react"
import { Button } from "../ui/button"
import { FilePicker } from "../file-picker"
async function readEntry(entry: FileSystemEntry): Promise<File[]> {
  if (entry.isFile) {
    const file = await new Promise<File>((resolve, reject) =>
      (entry as FileSystemFileEntry).file(resolve, reject),
    )
    Object.defineProperty(file, "webkitRelativePath", {
      value: entry.fullPath.replace(/^\//, ""),
      configurable: true,
    })
    return [file]
  }
  const reader = (entry as FileSystemDirectoryEntry).createReader(),
    files: File[] = []
  for (;;) {
    const entries = await new Promise<FileSystemEntry[]>((resolve, reject) =>
      reader.readEntries(resolve, reject),
    )
    if (!entries.length) return files
    for (const child of entries) files.push(...(await readEntry(child)))
  }
}
export function FolderPicker({
  onFiles,
  title,
  description,
}: {
  onFiles: (f: File[]) => void
  title: string
  description: string
}) {
  const ref = useRef<HTMLInputElement>(null),
    [error, setError] = useState("")
  return (
    <div
      onDropCapture={async (e) => {
        const entries = Array.from(e.dataTransfer.items, (it) =>
          it.webkitGetAsEntry?.(),
        ).filter((v): v is FileSystemEntry => !!v)
        if (!entries.some((en) => en.isDirectory)) return
        e.preventDefault()
        e.stopPropagation()
        try {
          const files = (await Promise.all(entries.map(readEntry))).flat()
          if (!files.length) throw new Error("This folder is empty.")
          onFiles(files)
        } catch (e) {
          setError(e instanceof Error ? e.message : "Unable to read folder.")
        }
      }}
    >
      <FilePicker
        label="Choose files"
        title={title}
        description={description}
        multiple
        onFiles={onFiles}
      >
        <Button variant="outline" onClick={() => ref.current?.click()}>
          Choose folder
        </Button>
      </FilePicker>
      <input
        type="file"
        hidden
        aria-label="Choose a local folder"
        ref={ref}
        {...{ webkitdirectory: "" }}
        multiple
        onChange={(e) => {
          onFiles(Array.from(e.target.files || []))
          e.target.value = ""
        }}
      />
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
