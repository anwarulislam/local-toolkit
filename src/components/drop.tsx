"use client"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { byId } from "@/catalog"
import { pageHandoff, suggestTools } from "@/core/handoff"
import { Button } from "./ui/button"
import { Input } from "./ui/input"
export function Drop() {
  const router = useRouter(),
    [files, setFiles] = useState<File[]>([]),
    [tool, setTool] = useState(""),
    [message, setMessage] = useState("")
  function choose(next: File[]) {
    setFiles(next)
    setTool(suggestTools(next)[0] ?? "")
    setMessage("")
  }
  async function paste() {
    try {
      if (!navigator.clipboard?.read) throw new Error()
      const incoming: File[] = []
      for (const item of await navigator.clipboard.read()) {
        const mime =
          item.types.find((t) => t.startsWith("image/")) ??
          item.types.find((t) => t === "text/plain")
        if (mime) {
          const blob = await item.getType(mime)
          incoming.push(
            new File(
              [blob],
              "clipboard." +
                (mime === "text/plain" ? "txt" : mime.split("/")[1]),
              { type: mime },
            ),
          )
        }
      }
      if (incoming.length) choose(incoming)
      else setMessage("No supported text or image found on the clipboard.")
    } catch {
      setMessage(
        "Clipboard access is unavailable. Paste into this area or choose a file.",
      )
    }
  }
  const suggestions = suggestTools(files)
  return (
    <section
      className="panel dashboard-drop"
      aria-label="Open local files"
      tabIndex={0}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        choose([...e.dataTransfer.files])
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
      <h2>Start with a file</h2>
      <p>
        Drop, paste or choose files to find tools that can open them. Files stay
        in this tab.
      </p>
      <label className="field">
        Choose local files
        <Input
          type="file"
          multiple
          onChange={(e) => {
            const list = Array.from(e.target.files ?? [])
            if (list.length) choose(list)
            e.target.value = ""
          }}
        />
      </label>
      <div className="toolbar">
        <Button variant="outline" onClick={paste}>
          Paste from clipboard
        </Button>
      </div>
      {files.length > 0 && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (tool) {
              pageHandoff.put(tool, files)
              router.push("/tools/" + tool + "/")
            }
          }}
        >
          <p>
            {files.map((f) => f.name + " (" + f.size + " bytes)").join(", ")}
          </p>
          <label className="field">
            Open with
            <select value={tool} onChange={(e) => setTool(e.target.value)}>
              {suggestions.map((id) => (
                <option key={id} value={id}>
                  {byId.get(id)?.name ?? id}
                </option>
              ))}
            </select>
          </label>
          <div className="toolbar">
            <Button type="submit" disabled={!tool}>
              Open tool
            </Button>
            <Button type="button" variant="outline" onClick={() => choose([])}>
              Clear selection
            </Button>
          </div>
        </form>
      )}
      <span role="status">{message}</span>
    </section>
  )
}
