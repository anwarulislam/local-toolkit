"use client"
import { useEffect, useState } from "react"
import { BenchFrame } from "../bench-frame"
import { Button } from "../ui/button"
import { Alert, AlertDescription } from "../ui/alert"
import { Tabs, TabsList, TabsTrigger } from "../ui/tabs"
import { usePdfFile } from "./use-pdf-file"
import { PdfInput } from "./pdf-input"
import { downloadResult } from "./use-document"
import { runTool } from "@/core"
import type { Options } from "@/core"
import { byteLabel, type PdfAudit } from "@/core/engines/pdf-audit"
import { metaIds } from "@/core/engines/pdf-audit-specs"
import { MetadataPanel } from "./metadata-panel"
import { StructurePanel } from "./structure-panel"
export function AuditPage({ id }: { id: string }) {
  const isMeta = metaIds.includes(id),
    tabs = isMeta
      ? ["Metadata", "Remove metadata", "Size analysis"]
      : ["Overview", "Pages", "Fonts", "Attachments", "Images & annotations"],
    initial = isMeta
      ? metaIds.indexOf(id)
      : [
          "pdf-structure",
          "",
          "pdf-fonts",
          "pdf-attachments",
          "pdf-color-space",
        ].indexOf(id)
  const [tab, setTab] = useState(tabs[Math.max(0, initial)]),
    state = usePdfFile(id),
    { file } = state,
    [reply, setReply] = useState<{
      file: File
      data?: PdfAudit
      error?: string
    } | null>(null),
    [saveError, setSaveError] = useState(""),
    [busy, setBusy] = useState(false)
  useEffect(() => {
    setSaveError("")
    if (!file) return
    const worker = new Worker(new URL("../../core/worker.ts", import.meta.url))
    worker.onmessage = ({ data }) => {
      try {
        setReply(
          data.ok
            ? { data: JSON.parse(data.result.value), file }
            : { error: data.error, file },
        )
      } catch {
        setReply({ file, error: "Invalid inspection result." })
      }
      worker.terminate()
    }
    worker.onerror = () => {
      setReply({ file, error: "Could not inspect this PDF." })
      worker.terminate()
    }
    worker.postMessage({ id, input: file, options: { action: "Inspect" } })
    return () => worker.terminate()
  }, [id, file])
  const a = reply?.file === file ? reply?.data : undefined,
    error = reply?.file === file ? reply?.error : ""
  async function save(o: Options) {
    if (!file) return
    setBusy(true)
    setSaveError("")
    try {
      const r = await runTool(id, file, o)
      downloadResult(r.value, r.mime, r.filename)
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Export failed.")
    } finally {
      setBusy(false)
    }
  }
  return (
    <BenchFrame
      id={id}
      status={
        saveError ||
        error ||
        (a
          ? "PDF " +
            a.version +
            " · " +
            a.pages.length +
            " pages · " +
            (isMeta
              ? byteLabel(a.size)
              : a.fonts.length +
                " fonts · " +
                a.attachments.length +
                " attachments")
          : file
            ? "Reading…"
            : "Open a PDF")
      }
      commands={
        file && (
          <Button size="sm" variant="outline" onClick={state.close}>
            Close
          </Button>
        )
      }
    >
      {!a ? (
        <PdfInput
          state={{ ...state, error: error || state.error }}
          title={isMeta ? "Drop a PDF" : "Drop a PDF to inspect"}
          description={
            isMeta
              ? "Read, edit or remove document metadata and inspect file size."
              : "Pages, sizes, fonts, attachments, color spaces and more."
          }
        />
      ) : (
        <div className="audit-workspace">
          <div className="audit-tabs">
            <strong>
              {file?.name}
              {!isMeta && " · " + byteLabel(a.size)}
            </strong>
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList>
                {tabs.map((t) => (
                  <TabsTrigger key={t} value={t}>
                    {t}
                    {t === "Pages"
                      ? " (" + a.pages.length + ")"
                      : t === "Fonts"
                        ? " (" + a.fonts.length + ")"
                        : t === "Attachments"
                          ? " (" + a.attachments.length + ")"
                          : ""}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>
          {saveError && (
            <Alert>
              <AlertDescription>{saveError}</AlertDescription>
            </Alert>
          )}
          {isMeta ? (
            <MetadataPanel audit={a} tab={tab} save={save} busy={busy} />
          ) : (
            <StructurePanel audit={a} tab={tab} save={save} busy={busy} />
          )}
        </div>
      )}
    </BenchFrame>
  )
}
