"use client"
import { useEditorModel } from "../editors/use-editor-model"
import { ToolInput } from "../editors/tool-form"
import { useTextSource } from "../editors/use-text-source"
import { Segments } from "../editors/codec-workspace"
import { gitCategories } from "@/core/engines/git-tools-specs"
import { BenchFrame } from "../bench-frame"
import { Card } from "../ui/card"
import { Badge } from "../ui/badge"
import { CopyButton } from "../copy-button"
export function GitCommandsPage({ id }: { id: string }) {
  const { source, change, o, update, job, status } = useEditorModel(id),
    rows: string[][] = JSON.parse(String(job.result?.value || "[]"))
  useTextSource(id, change)
  return (
    <BenchFrame id={id} status={status}>
      <div className="grid content-start gap-4 p-4">
        <ToolInput
          label="Search commands"
          placeholder="Search commands, e.g. undo, stash, rebase"
          value={source}
          change={change}
        />
        <div className="overflow-x-auto">
          <Segments
            label="Category"
            choices={gitCategories}
            value={String(o.section)}
            change={(v) => update("section", v)}
          />
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {rows.map(([cmd, category, desc, example]) => (
            <Card key={cmd} className="p-4">
              <h2>
                <code>{cmd}</code>
              </h2>
              <Badge>{category}</Badge>
              <p>{desc}</p>
              <div className="flex items-center justify-between gap-2">
                {example && <code>{example}</code>}
                <CopyButton label="Copy command" text={example || cmd} />
              </div>
            </Card>
          ))}
        </div>
      </div>
    </BenchFrame>
  )
}
