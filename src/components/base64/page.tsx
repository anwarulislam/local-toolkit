"use client"
import { useState, useEffect, useMemo } from "react"
import { BenchFrame } from "../bench-frame"
import { useLocalFile } from "../use-local-file"
import { Base64FilePanes } from "./file-panes"
import { Segments } from "../editors/codec-workspace"
import { TextPanes } from "../editors/text-panes"
import { CleanCheck } from "../editors/cleaner-page"
import { useTextJob } from "../editors/use-text-job"
import { Button } from "../ui/button"
export function Base64Page({ id }: { id: string }) {
  const [mode, M] = useState(id === "image-to-base64" ? "File" : "Text"),
    [direction, V] = useState(id === "base64-decode" ? "Decode" : "Encode"),
    [safe, Z] = useState(false),
    [s, S] = useState(""),
    [note, N] = useState(""),
    local = useLocalFile(id, "*/*"),
    o = useMemo(
      () => ({
        direction,
        output: "Text",
        format: safe ? "Base64URL" : "Base64",
      }),
      [direction, safe],
    ),
    job = useTextJob(id, s, o),
    out = String(job.result?.value || "")
  useEffect(() => {
    if (local.file) M("File")
  }, [local.file])
  return (
    <BenchFrame
      id={id}
      status={
        mode === "File"
          ? note
          : job.error ||
            String(job.result?.metrics?.status || "Type or paste text")
      }
    >
      <div className="editor-workspace">
        <div className="editor-toolbar">
          <Segments
            label="Input mode"
            choices={["Text", "File"]}
            value={mode}
            change={M}
          />
          {mode === "Text" && (
            <>
              <Segments
                label="Direction"
                choices={["Encode", "Decode"]}
                value={direction}
                change={V}
              />
              {direction === "Encode" && (
                <CleanCheck label="URL-safe (base64url)" v={safe} set={Z} />
              )}
              <Button
                variant="outline"
                size="sm"
                disabled={!out}
                onClick={() => {
                  S(out)
                  V(direction === "Encode" ? "Decode" : "Encode")
                }}
              >
                Use output as input
              </Button>
            </>
          )}
        </div>
        {mode === "File" ? (
          <Base64FilePanes
            id={id}
            file={local.file}
            load={local.load}
            clear={local.close}
            note={N}
          />
        ) : (
          <>
            {job.error && <p role="alert">{job.error}</p>}
            <TextPanes
              id={id}
              receiveHandoff={false}
              sourceLabel={direction === "Encode" ? "Text" : "Base64"}
              resultLabel={direction === "Encode" ? "Base64" : "Text"}
              source={s}
              change={S}
              result={out}
            />
          </>
        )}
      </div>
    </BenchFrame>
  )
}
