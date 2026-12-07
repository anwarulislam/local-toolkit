"use client"
import { useState } from "react"
import { describeTool, type Options, type Field as ToolField } from "@/core"
import { sqlExamples } from "@/core/engines/sql-build-specs"
import { BenchFrame } from "../bench-frame"
import { Field, FieldLabel } from "../ui/field"
import { Alert, AlertDescription } from "../ui/alert"
import { Input } from "../ui/input"
import { Amount } from "../codes/controls"
import { MenuSelect } from "../menu-select"
import { CleanCheck } from "./cleaner-page"
import { Segments } from "./codec-workspace"
import { TextPanes } from "./text-panes"
import { useTextJob } from "./use-text-job"
export function SqlBuildPage({ id }: { id: string }) {
  const spec = describeTool(id),
    [s, S] = useState(spec.example || ""),
    [o, O] = useState<Options>(() =>
      Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
    ),
    job = useTextJob(id, s, o),
    set = (k: string, v: string | number | boolean) =>
      O((p) => ({ ...p, [k]: v })),
    clause = id === "sql-in-clause"
  function control(f: ToolField) {
    const k = f.key
    if (f.type === "boolean")
      return (
        <CleanCheck key={k} label={f.label} v={!!o[k]} set={(v) => set(k, v)} />
      )
    if (f.type === "select" && k !== "dialect")
      return (
        <Segments
          key={k}
          label={f.label}
          choices={[...f.choices]}
          value={String(o[k])}
          change={(v) => {
            if (k === "mode" && Object.values(sqlExamples).includes(s))
              S(sqlExamples[v as keyof typeof sqlExamples])
            set(k, v)
          }}
        />
      )
    if (f.type === "number")
      return (
        <div key={k} className="min-w-40">
          <Amount
            label={f.label}
            min={f.min}
            max={f.max}
            value={Number(o[k])}
            change={(v) => set(k, v)}
          />
        </div>
      )
    return (
      <Field key={k} className="w-auto">
        <FieldLabel htmlFor={"sql-gen-" + k}>{f.label}</FieldLabel>
        {f.type === "select" ? (
          <MenuSelect
            id={"sql-gen-" + k}
            label={f.label}
            value={String(o[k])}
            options={f.choices}
            change={(v) => set(k, v)}
          />
        ) : (
          <Input
            id={"sql-gen-" + k}
            value={String(o[k])}
            onChange={(e) => set(k, e.target.value)}
          />
        )}
      </Field>
    )
  }
  return (
    <BenchFrame
      id={id}
      status={job.error || String(job.result?.metrics?.status || "Ready")}
    >
      <div className="editor-workspace">
        <div className="editor-toolbar">{spec.fields.map(control)}</div>
        {job.error && (
          <Alert>
            <AlertDescription>{job.error}</AlertDescription>
          </Alert>
        )}
        <TextPanes
          id={id}
          sourceLabel={clause ? "Values (one per line)" : String(o.mode)}
          resultLabel="SQL"
          source={s}
          change={S}
          result={String(job.result?.value || "")}
        />
      </div>
    </BenchFrame>
  )
}
