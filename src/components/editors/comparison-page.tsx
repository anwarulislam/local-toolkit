"use client"
import { useMemo, useState, useRef } from "react"
import { ArrowLeftRight, FolderOpen, Download, X } from "lucide-react"
import { Text as TextIcon } from "lucide-react"
import { BenchFrame } from "../bench-frame"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { Textarea } from "../ui/textarea"
import { FieldLabel } from "../ui/field"
import { Checkbox } from "../ui/checkbox"
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "../ui/empty"
import { Alert, AlertDescription } from "../ui/alert"
import { Table, TableBody, TableRow, TableCell } from "../ui/table"
import { Segments } from "./codec-workspace"
import { downloadResult } from "../pdf/use-document"
import { useTextJob } from "./use-text-job"
import { useTextSource } from "./use-text-source"
import type { Comparison } from "@/core/engines/comparison"
import { describeTool } from "@/core/manifest"
function Pane({
  id,
  title,
  value,
  set,
}: {
  id: string
  title: string
  value: string
  set: (s: string) => void
}) {
  const file = useRef<HTMLInputElement>(null),
    { load, cancel, notice } = useTextSource(id, set, title === "Original")
  return (
    <section
      className="editor-pane"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        e.stopPropagation()
        void load(e.dataTransfer.files[0])
      }}
    >
      <div className="editor-pane-head">
        <strong>{title}</strong>
        {value && <small>{value.split("\n").length} lines</small>}
        <div className="ml-auto flex gap-1">
          <Input
            className="sr-only"
            ref={file}
            type="file"
            aria-label={"Open " + title.toLowerCase() + " file"}
            tabIndex={-1}
            onChange={(e) => {
              void load(e.target.files?.[0])
              e.target.value = ""
            }}
          />
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={"Choose " + title.toLowerCase() + " file"}
            onClick={() => file.current?.click()}
          >
            <FolderOpen />
          </Button>
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={"Clear " + title.toLowerCase()}
            onClick={() => {
              cancel()
              set("")
            }}
          >
            <X />
          </Button>
        </div>
      </div>
      <Textarea
        aria-label={title + " text"}
        spellCheck={false}
        value={value}
        onChange={(e) => {
          cancel()
          set(e.target.value)
        }}
      />
      {notice && <small role="status">{notice}</small>}
    </section>
  )
}
export function ComparisonPage({ id }: { id: string }) {
  const spec = describeTool(id),
    [a, setA] = useState(""),
    [b, setB] = useState(""),
    [mode, setMode] = useState(
      String(spec.fields.find((f) => f.key === "mode")!.initial),
    ),
    [view, setView] = useState("Side by side"),
    [spaces, setSpaces] = useState(false),
    [ignoreCase, setCase] = useState(false),
    [limit, setLimit] = useState(400),
    opts = useMemo(
      () => ({
        modified: b,
        mode,
        ignoreWhitespace: spaces,
        ignoreCase,
        format: "Report",
      }),
      [b, mode, spaces, ignoreCase],
    ),
    job = useTextJob(id, a, opts),
    active = !!(a || b),
    r = useMemo(
      () =>
        active && job.result
          ? (JSON.parse(String(job.result.value)) as Comparison)
          : null,
      [active, job.result],
    )
  const status = !active
    ? "Paste two texts to compare"
    : job.error ||
      (!r
        ? "Comparing…"
        : r.added || r.removed
          ? r.added +
            " addition" +
            (r.added === 1 ? "" : "s") +
            ", " +
            r.removed +
            " deletion" +
            (r.removed === 1 ? "" : "s")
          : "Identical")
  return (
    <BenchFrame
      id={id}
      status={status}
      commands={
        <>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setA(b)
              setB(a)
            }}
          >
            <ArrowLeftRight />
            Swap
          </Button>
          <Button
            size="sm"
            disabled={!active || !r || !!job.error}
            onClick={() =>
              r && downloadResult(r.patch, "text/x-diff", "changes.diff")
            }
          >
            <Download />
            Export patch
          </Button>
        </>
      }
    >
      <div className="editor-workspace compare-board">
        <div className="editor-panes">
          <Pane id={id} title="Original" value={a} set={setA} />
          <Pane id={id} title="Modified" value={b} set={setB} />
        </div>
        <div className="editor-toolbar">
          <Segments
            label="Compare as"
            value={mode}
            change={setMode}
            choices={["Text / code", "JSON (semantic)"]}
          />
          <Segments
            label="View"
            choices={["Side by side", "Unified"]}
            value={view}
            change={setView}
          />
          <FieldLabel>
            <Checkbox
              checked={spaces}
              onCheckedChange={(v) => setSpaces(v === true)}
            />
            Ignore whitespace
          </FieldLabel>
          <FieldLabel>
            <Checkbox
              checked={ignoreCase}
              onCheckedChange={(v) => setCase(v === true)}
            />
            Ignore case
          </FieldLabel>
          {!active && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                if (mode === "JSON (semantic)") {
                  setA('{\n  "name": "Ada",\n  "count": 1\n}')
                  setB('{\n  "name": "Ada",\n  "count": 2\n}')
                } else {
                  setA("function greet(name) {\n  return 'Hello '+name;\n}")
                  setB(
                    "function greet(name, ending = '!') {\n  return 'Hello '+name+ending;\n}",
                  )
                }
              }}
            >
              Load sample
            </Button>
          )}
          {r && (
            <small>
              +{r.added}　−{r.removed}
            </small>
          )}
        </div>
        {active && job.error ? (
          <Alert>
            <AlertDescription>{job.error}</AlertDescription>
          </Alert>
        ) : !r ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <TextIcon />
              </EmptyMedia>
              <EmptyTitle>Differences appear here.</EmptyTitle>
            </EmptyHeader>
          </Empty>
        ) : view === "Unified" ? (
          <pre aria-label="Unified patch" className="diff-patch">
            {r.patch}
          </pre>
        ) : (
          <>
            <Table aria-label="Side by side differences" className="diff-table">
              <TableBody>
                {r.rows.slice(0, limit).map((row, i) => (
                  <TableRow key={i} data-change={row.kind === "change"}>
                    <TableCell>{row.left}</TableCell>
                    <TableCell data-present={row.left !== null}>
                      {row.oldText}
                    </TableCell>
                    <TableCell>{row.right}</TableCell>
                    <TableCell data-present={row.right !== null}>
                      {row.newText}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {r.rows.length > limit && (
              <Button
                variant="outline"
                onClick={() => setLimit((n) => n + 400)}
              >
                Show more lines
              </Button>
            )}
          </>
        )}
      </div>
    </BenchFrame>
  )
}
