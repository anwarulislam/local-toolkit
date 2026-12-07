"use client"
import { useEffect, useRef, useState, useMemo } from "react"
import { FolderOpen, X } from "lucide-react"
import { BenchFrame } from "../bench-frame"
import { Segments } from "./codec-workspace"
import { CopyButton } from "../copy-button"
import { Input } from "../ui/input"
import { Button } from "../ui/button"
import { Textarea } from "../ui/textarea"
import { Checkbox } from "../ui/checkbox"
import { Field, FieldLabel } from "../ui/field"
import { downloadResult } from "../pdf/use-document"
import { useTextSource } from "./use-text-source"
import { useTextJob } from "./use-text-job"
import { draftSample } from "@/core/engines/markdown-specs"
const key = "local-toolkit:markdown:draft"
export function MarkdownAuthor({ id }: { id: string }) {
  const [mode, M] = useState(id === "markdown-preview" ? "Preview" : "Split"),
    [s, S] = useState(draftSample),
    [ready, F] = useState(false),
    [saved, D] = useState(false),
    [remote, R] = useState(false),
    o = useMemo(() => ({ remote }), [remote]),
    job = useTextJob(id, s, o),
    r = job.result,
    picker = useRef<HTMLInputElement>(null),
    source = useTextSource(id, S)
  useEffect(() => {
    try {
      const draft = localStorage.getItem(key)
      if (draft !== null) S(draft)
    } catch {}
    F(true)
  }, [])
  useEffect(() => {
    if (!ready) return
    try {
      localStorage.setItem(key, s)
      D(true)
    } catch {
      D(false)
    }
  }, [s, ready])
  const html = String(r?.metrics?.HTML || "")
  return (
    <BenchFrame
      id={id}
      status={
        job.error ||
        `${s.trim() ? s.trim().split(/\s+/).length : 0} words · ${s.split("\n").length} lines · ${saved ? "draft autosaved locally" : "draft in this tab"}`
      }
      commands={
        <>
          <Segments
            label="View"
            choices={["Editor", "Split", "Preview"]}
            value={mode}
            change={M}
          />
          <CopyButton label="Copy HTML" text={html} />
          <Button
            size="sm"
            variant="outline"
            disabled={!r}
            onClick={() => r && downloadResult(r.value, r.mime, r.filename)}
          >
            HTML
          </Button>
          <Button
            size="sm"
            onClick={() => downloadResult(s, "text/markdown", "document.md")}
          >
            Export .md
          </Button>
        </>
      }
    >
      <div className="editor-workspace">
        {source.notice && <small role="status">{source.notice}</small>}
        <div
          className={
            "editor-panes md-author " + (mode === "Split" ? "" : "md-single")
          }
        >
          {mode !== "Preview" && (
            <section
              className="editor-pane"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                e.stopPropagation()
                void source.load(e.dataTransfer.files[0])
              }}
            >
              <header className="editor-pane-head">
                <span>Markdown</span>
                <Input
                  ref={picker}
                  hidden
                  type="file"
                  accept=".md,.markdown,.txt"
                  aria-label="Open local Markdown"
                  onChange={(e) => {
                    void source.load(e.target.files?.[0])
                    e.target.value = ""
                  }}
                />
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label="Open file"
                  onClick={() => picker.current?.click()}
                >
                  <FolderOpen />
                </Button>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label="Clear"
                  onClick={() => {
                    source.cancel()
                    S("")
                  }}
                >
                  <X />
                </Button>
              </header>
              <Textarea
                aria-label="Markdown source"
                spellCheck={false}
                value={s}
                onChange={(e) => {
                  source.cancel()
                  S(e.target.value)
                }}
              />
            </section>
          )}
          {mode !== "Editor" && (
            <section className="editor-pane">
              <header className="editor-pane-head">
                <span>Preview</span>
                <Field orientation="horizontal" className="w-auto">
                  <Checkbox
                    id="md-remote"
                    checked={remote}
                    onCheckedChange={(v) => R(!!v)}
                  />
                  <FieldLabel htmlFor="md-remote">
                    Load remote images
                  </FieldLabel>
                </Field>
              </header>
              {job.error ? (
                <p role="alert">{job.error}</p>
              ) : (
                <iframe
                  title="Markdown preview"
                  sandbox=""
                  referrerPolicy="no-referrer"
                  srcDoc={String(r?.value || "")}
                />
              )}
            </section>
          )}
        </div>
      </div>
    </BenchFrame>
  )
}
