"use client"
import { useState } from "react"
import { useEditorModel } from "./use-editor-model"
import { useTextSource } from "./use-text-source"
import { ToolInput } from "./tool-form"
import { Segments } from "./codec-workspace"
import { families } from "@/core/engines/reference-specs"
import { BenchFrame } from "../bench-frame"
import { Card } from "../ui/card"
import { Badge } from "../ui/badge"
import { Button } from "../ui/button"
import { CopyButton } from "../copy-button"
const sectionNames = [
  "",
  "Informational",
  "Success",
  "Redirection",
  "Client error",
  "Server error",
]
export function ReferencePage({ id }: { id: string }) {
  const { source, change, o, update, job, status } = useEditorModel(id),
    [selection, pick] = useState<string[] | null>(null),
    rows: string[][] = JSON.parse(String(job.result?.value || "[]")),
    ascii = id === "ascii-table",
    statusPage = id === "http-status"
  useTextSource(id, change)
  const list = (items: string[][]) => (
    <div
      className={
        ascii
          ? "grid grid-cols-[repeat(auto-fill,minmax(76px,1fr))] gap-2"
          : "grid gap-3 md:grid-cols-2 xl:grid-cols-3"
      }
    >
      {items.map((r) =>
        ascii ? (
          <Button
            key={r[1]}
            variant="outline"
            className="h-auto flex-col p-2 font-mono"
            aria-pressed={selection?.[1] === r[1]}
            onClick={() => pick(r)}
          >
            <strong>{r[0]}</strong>
            <small>
              {r[1]} · {r[2]}
            </small>
          </Button>
        ) : (
          <Card key={r[0]} className="p-4">
            <div className="flex items-center gap-2">
              <Badge>{statusPage ? r[0] : r[1]}</Badge>
              <h3>{statusPage ? r[1] : r[0]}</h3>
            </div>
            <p>{r[2]}</p>
            {!statusPage && (
              <div className="flex items-center justify-between gap-2">
                <code className="break-all">{r[3]}</code>
                <CopyButton text={r[3]} label={"Copy " + r[0]} />
              </div>
            )}
          </Card>
        ),
      )}
    </div>
  )
  return (
    <BenchFrame id={id} status={status}>
      <div className="grid content-start gap-3 p-4">
        <ToolInput
          label={
            ascii
              ? "Search ASCII table"
              : statusPage
                ? "Search status codes"
                : "Search headers"
          }
          value={source}
          change={change}
        />
        <div className="overflow-x-auto">
          <Segments
            label="Category"
            choices={families[id]}
            value={String(o.filter)}
            change={(v) => update("filter", v)}
          />
        </div>
        {ascii && selection && (
          <Card className="p-3">
            <strong>
              {selection[0]} · {selection[4]}
            </strong>
            <span>
              Decimal {selection[1]} · Hex {selection[2]} · Octal {selection[6]}{" "}
              · Binary {selection[5]}
            </span>
            <CopyButton
              label="Copy character"
              text={String.fromCharCode(+selection[1])}
            />
          </Card>
        )}
        {statusPage
          ? [1, 2, 3, 4, 5].map((i) => {
              const group = rows.filter((r) => +r[0][0] === i)
              return (
                !!group.length && (
                  <section key={i}>
                    <h2 className="py-2">
                      {i}xx · {sectionNames[i]}
                    </h2>
                    {list(group)}
                  </section>
                )
              )
            })
          : list(rows)}
      </div>
    </BenchFrame>
  )
}
