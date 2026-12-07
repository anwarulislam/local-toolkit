"use client"
import { useState, useEffect } from "react"
import { useLocalFile } from "../use-local-file"
import { FilePicker } from "../file-picker"
import { BenchFrame } from "../bench-frame"
import { ToolInput } from "./tool-form"
import { ReferenceTable } from "./reference-table"
import { runTool } from "@/core"
import { Badge } from "../ui/badge"
import { Button } from "../ui/button"
import { Card } from "../ui/card"
import { mimeTypes } from "@/core/engines/reference-data"
export function MimePage({ id }: { id: string }) {
  const { file, load, close: clear, hint: notice } = useLocalFile(id, "*/*"),
    [query, Q] = useState(""),
    [info, I] = useState<{
      f: File
      contents: string
      extension: string
    } | null>(null),
    [error, E] = useState(""),
    q = query.trim().toLowerCase(),
    rows = mimeTypes.filter((r) => r.some((x) => x.toLowerCase().includes(q)))
  useEffect(() => {
    let live = true
    E("")
    if (file)
      void runTool(id, file)
        .then((r) => {
          if (live) I({ ...JSON.parse(String(r.metrics?.file)), f: file })
        })
        .catch((e) => {
          if (live) E(String(e))
        })
    return () => {
      live = false
    }
  }, [id, file])
  return (
    <BenchFrame
      id={id}
      status={
        error || notice || rows.length + " of " + mimeTypes.length + " types"
      }
    >
      <div className="grid content-start gap-4 p-4">
        <ToolInput
          label="Search by extension or MIME type"
          value={query}
          change={Q}
          placeholder=".webp, application/json, spreadsheet…"
        />
        {file ? (
          <Card className="p-4">
            <div className="flex flex-wrap items-center gap-4">
              <strong>{file.name}</strong>
              <span>
                Browser says <Badge>{file.type || "Unknown"}</Badge>
              </span>
              <span>
                Contents look like{" "}
                <Badge>{info?.f === file ? info.contents : "Checking…"}</Badge>
              </span>
              <Button variant="outline" size="sm" onClick={clear}>
                Clear file
              </Button>
            </div>
          </Card>
        ) : (
          <FilePicker
            label="Inspect local file"
            title="Drop any file"
            description="Identify the MIME type from the file’s contents."
            onFiles={load}
          />
        )}
        <Card className="p-4">
          <h2>MIME types</h2>
          <ReferenceTable
            copy
            cols={["Extension", "MIME type", "Description"]}
            rows={rows}
          />
        </Card>
      </div>
    </BenchFrame>
  )
}
