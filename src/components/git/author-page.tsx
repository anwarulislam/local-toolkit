"use client"
import { useEditorModel } from "../editors/use-editor-model"
import { useTextSource } from "../editors/use-text-source"
import { ToolInput, ToolControl, TextResult } from "../editors/tool-form"
import { BenchFrame } from "../bench-frame"
import { Card } from "../ui/card"
import { Button } from "../ui/button"
import { describeTool } from "@/core"
import { downloadResult } from "../pdf/use-document"
export function GitAuthorPage({ id }: { id: string }) {
  const { source, change, o, update, job, status } = useEditorModel(id),
    spec = describeTool(id),
    ignore = id === "gitignore-generator",
    branch = id === "git-branch-name",
    result = job.result,
    out = String(result?.value || "")
  useTextSource(id, change)
  const control = (f: (typeof spec.fields)[number]) => (
    <ToolControl
      key={f.key}
      f={f}
      v={o[f.key]}
      change={(v) => update(f.key, v)}
      multi={f.key === "body" || f.key === "change"}
    />
  )
  return (
    <BenchFrame
      id={id}
      status={status}
      commands={
        ignore && (
          <Button
            size="sm"
            disabled={!result}
            onClick={() =>
              result &&
              downloadResult(result.value, result.mime, result.filename)
            }
          >
            Download .gitignore
          </Button>
        )
      }
    >
      <div className="worksheet-layout">
        <Card className="audio-card">
          {ignore ? (
            <>
              <h2>Templates</h2>
              <div className="grid grid-cols-2 gap-2">
                {spec.fields.map(control)}
              </div>
              <ToolInput
                label="Your own rules"
                multi
                value={source}
                change={change}
              />
            </>
          ) : (
            <>
              {spec.fields.slice(0, 2).map(control)}
              <ToolInput
                label={branch ? "Description" : "Summary"}
                value={source}
                change={change}
              />
              {spec.fields
                .slice(2)
                .filter((f) => f.key !== "change" || o.breaking)
                .map(control)}
            </>
          )}
        </Card>
        <div className="grid content-start gap-3">
          <TextResult
            title={
              ignore ? ".gitignore" : branch ? "Branch name" : "Commit message"
            }
            text={out}
          />
          {ignore && (
            <Card className="p-4">
              <p>
                Some browsers rename files that start with a dot. A ZIP keeps
                the .gitignore filename.
              </p>
              <Button
                variant="outline"
                disabled={!result}
                onClick={async () => {
                  const { zipSync, strToU8 } = await import("fflate")
                  const zip = zipSync({ ".gitignore": strToU8(out) })
                  downloadResult(
                    new Blob([new Uint8Array(zip)], {
                      type: "application/zip",
                    }),
                    "application/zip",
                    "gitignore.zip",
                  )
                }}
              >
                Download ZIP
              </Button>
            </Card>
          )}
          {!ignore && (
            <TextResult
              title="Command"
              text={String(result?.metrics?.command || "")}
            />
          )}
        </div>
      </div>
    </BenchFrame>
  )
}
