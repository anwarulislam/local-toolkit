"use client"
import { useState } from "react"
import { useEditorModel } from "./use-editor-model"
import { TextPanes } from "./text-panes"
import { ReferenceTable } from "./reference-table"
import { BenchFrame } from "../bench-frame"
import { Button } from "../ui/button"
export function UnicodePage({ id }: { id: string }) {
  const { source, change, job, status } = useEditorModel(id),
    [limit, L] = useState(250),
    rows: string[][] = JSON.parse(String(job.result?.value || "[]"))
  return (
    <BenchFrame id={id} status={status}>
      <div className="editor-workspace">
        <TextPanes
          id={id}
          sourceLabel="Input"
          resultLabel="Characters"
          source={source}
          change={(v) => {
            change(v)
            L(250)
          }}
          result={rows.map((r) => r.join("\t")).join("\n")}
          hideResultText
        >
          <div className="overflow-auto">
            <ReferenceTable
              cols={[
                "Char",
                "Code point",
                "Decimal",
                "UTF-8",
                "UTF-16",
                "HTML",
                "Type",
              ]}
              rows={rows.slice(0, limit)}
            />
            {rows.length > limit && (
              <Button onClick={() => L(limit + 250)}>
                Show more characters
              </Button>
            )}
          </div>
        </TextPanes>
      </div>
    </BenchFrame>
  )
}
