"use client"
import { useEffect, useState } from "react"
import { runTool, type Result } from "@/core"
import { pageHandoff } from "@/core/handoff"
import { BenchFrame } from "../bench-frame"
import { Card } from "../ui/card"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { FilePicker } from "../file-picker"
import { CopyButton } from "../copy-button"
import { Segments } from "../editors/codec-workspace"
import { ToolInput } from "../editors/tool-form"
import { CleanCheck } from "../editors/cleaner-page"
import { downloadResult } from "../pdf/use-document"
export function HashPage({ id }: { id: string }) {
  const [mode, M] = useState("Text"),
    [s, S] = useState(""),
    [files, F] = useState<File[]>([]),
    [o, O] = useState({ format: "Hex", upper: false, hmac: false, secret: "" }),
    [result, R] = useState<Result | null>(null),
    [error, E] = useState(""),
    text = mode === "Text",
    rows: { name: string; size: number; hashes: Record<string, string> }[] =
      JSON.parse(String(result?.value || "[]"))
  useEffect(() => {
    const take = () => {
      const fs = pageHandoff.take(id)
      if (fs.length) {
        F(fs)
        M("Files")
      }
    }
    const f = requestAnimationFrame(take)
    window.addEventListener("local-toolkit-open-files", take)
    return () => {
      cancelAnimationFrame(f)
      window.removeEventListener("local-toolkit-open-files", take)
    }
  }, [id])
  useEffect(() => {
    let live = true
    E("")
    R(null)
    if (text || files.length)
      void runTool(id, text ? s : files, { ...o, hmac: text && o.hmac })
        .then((v) => {
          if (live) R(v)
        })
        .catch((e) => {
          if (live) E(e.message)
        })
    return () => {
      live = false
    }
  }, [id, text, s, files, o])
  return (
    <BenchFrame
      id={id}
      status={error || String(result?.metrics?.status || "Ready")}
    >
      <div className="grid content-start gap-4 p-4">
        <Segments
          label="Input"
          choices={["Text", "Files"]}
          value={mode}
          change={M}
        />
        {text ? (
          <ToolInput multi label="Input text" value={s} change={S} />
        ) : (
          <FilePicker
            label="Open files to hash"
            title="Drop files to hash"
            description="Hash file contents locally with Web Crypto."
            multiple
            onFiles={F}
          />
        )}
        <div className="editor-toolbar">
          <Segments
            label="Encoding"
            choices={["Hex", "Base64"]}
            value={o.format}
            change={(format) => O((p) => ({ ...p, format }))}
          />
          {o.format === "Hex" && (
            <CleanCheck
              label="Uppercase"
              v={o.upper}
              set={(upper) => O((p) => ({ ...p, upper }))}
            />
          )}{" "}
          {text ? (
            <>
              <CleanCheck
                label="HMAC"
                v={o.hmac}
                set={(hmac) => O((p) => ({ ...p, hmac }))}
              />
              {o.hmac && (
                <Input
                  className="max-w-xs"
                  aria-label="Secret key"
                  type="password"
                  autoComplete="off"
                  value={o.secret}
                  onChange={(e) => O((p) => ({ ...p, secret: e.target.value }))}
                />
              )}
            </>
          ) : (
            <Button
              variant="outline"
              disabled={!result}
              onClick={() =>
                downloadResult(
                  String(result?.metrics?.sums || ""),
                  "text/plain",
                  "SHA256SUMS",
                )
              }
            >
              Export SHA256SUMS
            </Button>
          )}
        </div>
        {rows.map((v, i) => (
          <Card key={i} className="p-4">
            {!text && (
              <h2>
                {v.name} · {v.size} B
              </h2>
            )}
            {Object.entries(v.hashes).map(([k, h]) => (
              <div key={k} className="grid gap-1 border-b py-2">
                <b>
                  {k} {k === "SHA-1" && <small>legacy</small>}
                </b>
                <div className="flex justify-between gap-2">
                  <code className="break-all">{h}</code>
                  <CopyButton text={h} label={"Copy " + k} />
                </div>
              </div>
            ))}
          </Card>
        ))}
      </div>
    </BenchFrame>
  )
}
