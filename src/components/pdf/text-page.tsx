"use client"
import { useEffect, useMemo, useState } from "react"
import { useDocument, downloadResult } from "./use-document"
import { PdfInput } from "./pdf-input"
import {
  exportPdfText,
  pdfTextPages,
  pdfTextReport,
} from "@/core/engines/pdf-render"
import { BenchFrame } from "../bench-frame"
import { CopyButton } from "../copy-button"
import { Button } from "../ui/button"
import { Field, FieldLabel } from "../ui/field"
import { Checkbox } from "../ui/checkbox"
import { Textarea } from "../ui/textarea"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "../ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table"
export function PdfTextPage({ id }: { id: string }) {
  const state = useDocument(id),
    { file, doc } = state,
    [data, setData] = useState<{ doc: typeof doc; pages: string[] } | null>(
      null,
    ),
    [error, setError] = useState(""),
    [breaks, setBreaks] = useState(true)
  useEffect(() => {
    setData(null)
    setError("")
    setBreaks(true)
    if (!doc) return
    const ctrl = new AbortController()
    pdfTextPages(doc, ctrl.signal)
      .then((pages) => {
        if (!ctrl.signal.aborted) setData({ doc, pages })
      })
      .catch((e) => {
        if (!ctrl.signal.aborted) setError(String(e))
      })
    return () => ctrl.abort()
  }, [doc])
  const pages = data && data.doc === doc ? data.pages : null,
    plain = id === "pdf-to-text",
    html = id === "pdf-to-html",
    stem = file?.name.replace(/\.pdf$/i, "") || "document"
  const result = useMemo(
      () => (pages ? exportPdfText(id, pages, { breaks }, stem) : null),
      [id, pages, breaks, stem],
    ),
    report = useMemo(() => (pages ? pdfTextReport(pages) : null), [pages])
  const text = String(result?.value ?? "")
  return (
    <BenchFrame
      id={id}
      status={
        state.error ||
        error ||
        (report
          ? plain
            ? pages?.length +
              " pages · " +
              (text.trim() ? text.trim().split(/\s+/).length : 0) +
              " words"
            : report.metrics.Words + " words · " + pages?.length + " pages"
          : doc
            ? "Reading text…"
            : "Open a PDF")
      }
      commands={
        file && (
          <>
            <Button variant="ghost" onClick={state.close}>
              Close
            </Button>
            {result && (plain || html) && (
              <>
                <CopyButton label={html ? "Copy HTML" : "Copy"} text={text} />
                <Button
                  onClick={() =>
                    downloadResult(text, result.mime, result.filename)
                  }
                >
                  Download {html ? ".html" : ".txt"}
                </Button>
              </>
            )}
          </>
        )
      }
    >
      {!doc ? (
        <PdfInput
          state={state}
          description={
            plain
              ? "Extract the text layer from every page."
              : html
                ? "Convert the PDF text layer into HTML."
                : "Count words and characters across your PDF."
          }
        />
      ) : error ? (
        <p role="alert">{error}</p>
      ) : !result ? (
        <p>Reading text…</p>
      ) : plain ? (
        <div className="pdf-text-form">
          <Field orientation="horizontal">
            <FieldLabel>
              <Checkbox
                checked={breaks}
                onCheckedChange={(v) => setBreaks(v === true)}
              />
              Mark page breaks
            </FieldLabel>
          </Field>
          <Textarea
            spellCheck={false}
            aria-label="Extracted text"
            value={text}
            readOnly
          />
        </div>
      ) : (
        report && (
          <div className="pdf-report">
            <div className="pdf-stats">
              {Object.entries(report.metrics).map(([k, v], i) => (
                <Card size="sm" key={k} className={i < 3 ? "bg-accent" : ""}>
                  <CardHeader>
                    <CardDescription>{k}</CardDescription>
                    <CardTitle>{v}</CardTitle>
                  </CardHeader>
                </Card>
              ))}
            </div>
            <Card>
              <CardHeader>
                <CardTitle>
                  {html ? "HTML preview (sanitized, no scripts)" : "Per page"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {html ? (
                  <iframe sandbox="" title="HTML preview" srcDoc={text} />
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        {["Page", "Words", "Characters"].map((v) => (
                          <TableHead key={v}>{v}</TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {report.perPage.map((row) => (
                        <TableRow key={row.page}>
                          <TableCell>{row.page}</TableCell>
                          <TableCell>{row.words}</TableCell>
                          <TableCell>{row.characters}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>
        )
      )}
    </BenchFrame>
  )
}
