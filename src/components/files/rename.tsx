"use client"
import { useState } from "react"
import { BenchFrame } from "../bench-frame"
import { Button } from "../ui/button"
import { Inspector } from "../inspector"
import { FolderPicker } from "./folder-picker"
import { useLocalFiles } from "../use-local-images"
import { renamePlan } from "@/core/engines/rename"
import { renameSpecs, patterns } from "@/core/engines/rename-specs"
import { runTool, type Options } from "@/core"
import { downloadResult } from "../pdf/use-document"
export function RenamePage({ id }: { id: string }) {
  const local = useLocalFiles(id, false, ""),
    spec = renameSpecs[0],
    [o, set] = useState<Options>(() =>
      Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
    ),
    [open, panel] = useState(true),
    [error, fail] = useState(""),
    [busy, working] = useState(false)
  let rows: ReturnType<typeof renamePlan> = [],
    problem = ""
  try {
    rows = renamePlan(local.files, o)
  } catch (e) {
    problem = String(e)
  }
  async function save() {
    working(true)
    fail("")
    try {
      const r = await runTool(id, local.files, o)
      downloadResult(r.value, r.mime, r.filename)
    } catch (e) {
      fail(String(e))
    } finally {
      working(false)
    }
  }
  return (
    <BenchFrame
      id={id}
      status={
        local.error ||
        local.hint ||
        `${rows.filter((r) => r.name !== r.output).length} of ${rows.length} names change`
      }
      commands={
        !!local.files.length && (
          <>
            <Button variant="outline" onClick={local.clear}>
              Clear
            </Button>
            <Button disabled={busy || !!problem} onClick={save}>
              Download {rows.length} as ZIP
            </Button>
          </>
        )
      }
      inspector={
        !!local.files.length && (
          <Inspector
            spec={spec}
            name="Rename settings"
            options={o}
            change={(k, v) => set({ ...o, [k]: v })}
            open={open}
            setOpen={panel}
            summary={
              <div className="p-3">
                <p>Tokens: {"{name} {n} {date} {size} {ext}"}</p>
                {patterns.map((p) => (
                  <Button
                    size="sm"
                    variant="ghost"
                    key={p}
                    onClick={() => set({ ...o, pattern: p })}
                  >
                    {p}
                  </Button>
                ))}
              </div>
            }
          />
        )
      }
    >
      <div className="tool-stage">
        {!local.files.length ? (
          <FolderPicker
            title="Drop files to rename"
            description="Preview the new names and download the files as a ZIP."
            onFiles={local.add}
          />
        ) : (
          <section className="panel">
            {rows.map((r, i) => (
              <div key={i} className="grid grid-cols-[1fr_auto_1fr] gap-4 py-2">
                <span>{r.name}</span>
                <span>→</span>
                <strong>{r.output}</strong>
              </div>
            ))}
          </section>
        )}
        {(problem || error || local.error) && (
          <p role="alert">{problem || error || local.error}</p>
        )}
      </div>
    </BenchFrame>
  )
}
