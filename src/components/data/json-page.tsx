"use client"
import { useRef } from "react"
import { JsonView, defaultStyles } from "react-json-view-lite"
import "react-json-view-lite/dist/index.css"
import { BenchFrame } from "../bench-frame"
import { useEditorModel } from "../editors/use-editor-model"
import { useTextSource } from "../editors/use-text-source"
import { jsonViews, studioSample } from "@/core/engines/json-studio-specs"
import { Segments } from "../editors/codec-workspace"
import { CleanCheck } from "../editors/cleaner-page"
import { Input } from "../ui/input"
import { Textarea } from "../ui/textarea"
import { Button } from "../ui/button"
import { CopyButton } from "../copy-button"
import { ReferenceTable } from "../editors/reference-table"
import { downloadResult } from "../pdf/use-document"
import { runTool } from "@/core"
export function JsonStudioPage({ id }: { id: string }) {
  const { source, change, o, update, job, status } = useEditorModel(id),
    r = job.result,
    m = r?.metrics,
    view = String(o.view),
    file = useTextSource(id, change),
    picker = useRef<HTMLInputElement>(null),
    raw = String(m?.raw || ""),
    cols: string[] = JSON.parse(String(m?.columns || "[]")),
    rows: Record<string, unknown>[] = JSON.parse(String(m?.rows || "[]"))
  let tree
  try {
    tree =
      view === "Tree" && raw
        ? o.lines
          ? raw.split("\n").map((x) => JSON.parse(x))
          : JSON.parse(raw)
        : undefined
  } catch {}
  const format = async (minify: boolean) => {
    if (!r) return
    const result = await runTool(id, source, { ...o, view: "Raw", minify })
    change(String(result.value))
  }
  return (
    <BenchFrame
      id={id}
      status={file.notice || status}
      commands={
        <>
          <CopyButton label="Copy" text={String(r?.value || "")} />
          <Button
            size="sm"
            disabled={!r}
            onClick={() => r && downloadResult(r.value, r.mime, r.filename)}
          >
            Export
          </Button>
        </>
      }
      inspector={
        <aside
          className="bench-inspector data-side"
          aria-label="Document options"
        >
          <h2>Document</h2>
          {m ? (
            <dl>
              {[
                ["Size", m.bytes + " B"],
                ["Depth", m.depth],
                ["Keys", m.keys + " · " + m.unique + " unique"],
                ["Objects", m.objects],
                ["Arrays", m.arrays],
                ["Values", m.values],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p>No document yet.</p>
          )}
          <h2>Formatting</h2>
          <Segments
            caption
            label="Indentation"
            value={String(o.indent)}
            choices={["2 spaces", "4 spaces", "Tab"]}
            change={(v) => update("indent", v)}
          />
          <CleanCheck
            label="Sort keys alphabetically"
            v={!!o.sort}
            set={(v) => update("sort", v)}
          />
          <CleanCheck
            label="JSON Lines (one value per line)"
            v={!!o.lines}
            set={(v) => update("lines", v)}
          />
          <Button
            variant="outline"
            disabled={!r}
            onClick={() => void format(false)}
          >
            Beautify
          </Button>
          <Button
            variant="outline"
            disabled={!r}
            onClick={() => void format(true)}
          >
            Minify
          </Button>
        </aside>
      }
    >
      <div
        className="editor-workspace"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          e.stopPropagation()
          void file.load(e.dataTransfer.files[0])
        }}
      >
        <div className="editor-toolbar">
          <div className="overflow-x-auto">
            <Segments
              label="Document view"
              choices={jsonViews}
              value={view}
              change={(v) => update("view", v)}
            />
          </div>
          <Input
            ref={picker}
            type="file"
            hidden
            aria-label="Open JSON file"
            accept=".json,.jsonl,.ndjson,application/json"
            onChange={(e) => {
              void file.load(e.target.files?.[0])
              e.target.value = ""
            }}
          />
          <Button variant="outline" onClick={() => picker.current?.click()}>
            Open
          </Button>
          {!source && (
            <Button variant="outline" onClick={() => change(studioSample)}>
              Sample
            </Button>
          )}
        </div>
        {source && job.error && <p role="alert">{job.error}</p>}
        {view === "Raw" ? (
          <Textarea
            aria-label="JSON input"
            className="min-h-52 flex-1 font-mono"
            spellCheck={false}
            value={source}
            onChange={(e) => {
              file.cancel()
              change(e.target.value)
            }}
          />
        ) : view === "Tree" && tree !== undefined ? (
          <div className="json-document-tree overflow-auto">
            {tree !== null && typeof tree === "object" ? (
              <JsonView
                style={{
                  ...defaultStyles,
                  container: "json-tree-root",
                  label: "font-medium text-foreground",
                  numberValue: "text-primary",
                  stringValue: "text-foreground",
                  booleanValue: "text-primary",
                  nullValue: "text-muted-foreground",
                  punctuation: "text-muted-foreground",
                }}
                data={tree}
                shouldExpandNode={(level) => level < 3}
                clickToExpandNode
              />
            ) : (
              <pre>{JSON.stringify(tree)}</pre>
            )}
          </div>
        ) : view === "Table" ? (
          <div className="overflow-auto">
            <ReferenceTable
              cols={cols}
              rows={rows.map((v) =>
                cols.map((k) =>
                  typeof v[k] === "object"
                    ? JSON.stringify(v[k])
                    : String(v[k] ?? ""),
                ),
              )}
            />
            {rows.length === 500 && (
              <small>
                Showing up to 500 rows. Export includes the full document.
              </small>
            )}
          </div>
        ) : (
          <Textarea
            readOnly
            aria-label={view + " output"}
            className="min-h-52 flex-1 font-mono"
            value={String(r?.value || "")}
          />
        )}
      </div>
    </BenchFrame>
  )
}
