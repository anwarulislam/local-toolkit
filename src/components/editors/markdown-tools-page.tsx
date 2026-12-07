"use client"
import { useState } from "react"
import { Download } from "lucide-react"
import { BenchFrame } from "../bench-frame"
import { Segments } from "./codec-workspace"
import { Field, FieldLabel } from "../ui/field"
import { Checkbox } from "../ui/checkbox"
import { TextPanes } from "./text-panes"
import { useTextJob } from "./use-text-job"
import { Button } from "../ui/button"
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "../ui/table"
import { Alert, AlertDescription } from "../ui/alert"
import { downloadResult } from "../pdf/use-document"
import { describeTool, type Options } from "@/core"
import type { MarkdownLink } from "@/core/engines/markdown"
export function MarkdownToolsPage({ id }: { id: string }) {
  const spec = describeTool(id),
    [s, S] = useState(spec.example || ""),
    [o, O] = useState<Options>(() =>
      Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
    ),
    job = useTextJob(id, s, o),
    r = job.result,
    links = id === "markdown-link-extractor",
    toc = id === "markdown-toc",
    rows: MarkdownLink[] = r?.metrics?.Rows
      ? JSON.parse(String(r.metrics.Rows))
      : [],
    out = toc
      ? "Table of contents"
      : links
        ? "Links"
        : id === "html-to-markdown"
          ? "Markdown"
          : id === "markdown-to-html"
            ? "HTML (sanitized)"
            : "Formatted Markdown"
  return (
    <BenchFrame
      id={id}
      status={job.error || String(r?.metrics?.status || "Ready")}
    >
      <div className="editor-workspace">
        {toc && (
          <div className="editor-toolbar">
            <Segments
              label="Heading levels"
              choices={["H1–H2", "H1–H3", "All"]}
              value={String(o.depth)}
              change={(v) => O((p) => ({ ...p, depth: v }))}
            />
            <Field orientation="horizontal" className="w-auto">
              <Checkbox
                id="md-numbered"
                checked={!!o.numbered}
                onCheckedChange={(v) => O((p) => ({ ...p, numbered: !!v }))}
              />
              <FieldLabel htmlFor="md-numbered">Numbered</FieldLabel>
            </Field>
          </div>
        )}
        {job.error && (
          <Alert>
            <AlertDescription>{job.error}</AlertDescription>
          </Alert>
        )}
        <TextPanes
          id={id}
          sourceLabel={id === "html-to-markdown" ? "HTML" : "Markdown"}
          resultLabel={out}
          source={s}
          change={S}
          result={String(r?.value || "")}
          hideResultText={links}
          resultActions={
            <Button
              size="icon-sm"
              variant="ghost"
              disabled={!r}
              aria-label="Download"
              onClick={() => r && downloadResult(r.value, r.mime, r.filename)}
            >
              <Download />
            </Button>
          }
        >
          {links && (
            <Table>
              <TableHeader>
                <TableRow>
                  {["Line", "Kind", "Text", "URL"].map((h) => (
                    <TableHead key={h}>{h}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((v, i) => (
                  <TableRow key={i}>
                    <TableCell>{v.line}</TableCell>
                    <TableCell>{v.kind}</TableCell>
                    <TableCell>{v.text}</TableCell>
                    <TableCell>{v.url}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </TextPanes>
      </div>
    </BenchFrame>
  )
}
