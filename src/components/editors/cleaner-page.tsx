"use client"
import { useState } from "react"
import { BenchFrame } from "../bench-frame"
import { Button } from "../ui/button"
import { Field, FieldLabel, FieldSet, FieldLegend } from "../ui/field"
import { Checkbox } from "../ui/checkbox"
import { Inspector } from "../inspector"
import { Segments } from "./codec-workspace"
import { TextPanes } from "./text-panes"
import { useTextJob } from "./use-text-job"
import { CopyButton } from "../copy-button"
import { downloadResult } from "../pdf/use-document"
import {
  cleanGroups,
  cleanerDefaults,
  extractNames,
} from "@/core/engines/clean-specs"
import { describeTool, type Options } from "@/core"
import { byId } from "@/catalog"
export function CleanCheck({
  label,
  v,
  set,
}: {
  label: string
  v: boolean
  set: (v: boolean) => void
}) {
  return (
    <Field orientation="horizontal" className="w-auto">
      <Checkbox
        id={"clean-" + label}
        checked={v}
        onCheckedChange={(b) => set(!!b)}
      />
      <FieldLabel htmlFor={"clean-" + label}>{label}</FieldLabel>
    </Field>
  )
}
export function CleanerPage({ id }: { id: string }) {
  const [s, S] = useState(""),
    [o, O] = useState<Options>(() => cleanerDefaults(id)),
    [open, P] = useState(true),
    change = (k: string, v: string | boolean | number) =>
      O((p) => ({ ...p, [k]: v })),
    job = useTextJob("text-cleaner", s, o),
    r = job.result,
    out = String(r?.value || ""),
    ex = o.mode === "Extract",
    count = (s: string) => (s ? s.split(/\r\n|\r|\n/).length : 0)
  return (
    <BenchFrame
      id={id}
      status={job.error || String(r?.metrics?.status || "Ready")}
      commands={
        <>
          <Button
            size="sm"
            variant="outline"
            disabled={!r || !s}
            onClick={() => {
              S(out)
              if (o.shuffle || o.reverse)
                O((p) => ({ ...p, shuffle: false, reverse: false }))
            }}
          >
            Apply
          </Button>
          <CopyButton label="Copy result" text={out} />
          <Button
            size="sm"
            variant="outline"
            disabled={!r || !s}
            onClick={() => r && downloadResult(r.value, r.mime, r.filename)}
          >
            Export
          </Button>
        </>
      }
      inspector={
        <Inspector
          name={byId.get(id)!.name}
          spec={describeTool("text-cleaner")}
          options={o}
          change={change}
          open={open}
          setOpen={P}
          visual
          wrapControls={() => (
            <>
              <div className="side-section">
                <Segments
                  label="Operation"
                  choices={["Clean", "Extract"]}
                  value={String(o.mode)}
                  change={(v) => change("mode", v)}
                />
              </div>
              {ex ? (
                <FieldSet className="side-section">
                  <FieldLegend>Extract</FieldLegend>
                  <Segments
                    label="Extract"
                    choices={extractNames}
                    value={String(o.extract)}
                    change={(v) => change("extract", v)}
                  />
                  <CleanCheck
                    label="Unique only"
                    v={!!o.unique}
                    set={(v) => change("unique", v)}
                  />
                </FieldSet>
              ) : (
                Object.entries(cleanGroups).map(([section, fs]) => (
                  <FieldSet key={section} className="side-section">
                    <FieldLegend>{section}</FieldLegend>
                    {Object.entries(fs).map(([k, label]) => (
                      <CleanCheck
                        key={k}
                        label={label}
                        v={!!o[k]}
                        set={(v) => {
                          if (
                            ["asc", "desc", "natural", "length"].includes(k) &&
                            v
                          )
                            O((p) => ({
                              ...p,
                              asc: false,
                              desc: false,
                              natural: false,
                              length: false,
                              [k]: true,
                            }))
                          else change(k, v)
                        }}
                      />
                    ))}
                  </FieldSet>
                ))
              )}
            </>
          )}
        />
      }
    >
      <div className="editor-workspace">
        {job.error && <p role="alert">{job.error}</p>}
        <TextPanes
          id={id}
          sourceLabel="Input text"
          resultLabel={ex ? "Extracted" : "Result"}
          source={s}
          result={out}
          change={S}
          sourceActions={<small>{count(s)} lines</small>}
          resultActions={<small>{count(out)} lines</small>}
        />
      </div>
    </BenchFrame>
  )
}
