"use client"
import { BenchFrame } from "../bench-frame"
import { Input } from "../ui/input"
import { Field, FieldLabel } from "../ui/field"
import { Alert, AlertDescription } from "../ui/alert"
import { Segments } from "./codec-workspace"
import { TextPanes } from "./text-panes"
import { useRegex, RegexCheck } from "./regex-controls"
import { captures } from "@/core/engines/regex-specs"
export function RegexPartsPage({ id }: { id: string }) {
  const { source, change, o, update, job, status } = useRegex(id),
    split = id === "regex-splitter"
  return (
    <BenchFrame id={id} status={status}>
      <div className="editor-workspace">
        <div className="editor-toolbar">
          {["pattern", "flags"].map((k) => (
            <Field
              key={k}
              className={k === "pattern" ? "max-w-lg" : "max-w-24"}
            >
              <FieldLabel htmlFor={"rx-" + k}>
                {k === "pattern" ? "Pattern" : "Flags"}
              </FieldLabel>
              <Input
                id={"rx-" + k}
                className="font-mono"
                value={String(o[k])}
                onChange={(e) => update(k, e.target.value)}
                spellCheck={false}
              />
            </Field>
          ))}
          {!split && (
            <Segments
              label="Capture"
              caption
              choices={captures}
              value={String(o.capture)}
              change={(v) => update("capture", v)}
            />
          )}
          <RegexCheck
            label={split ? "Drop empty parts" : "Unique only"}
            checked={!!o[split ? "drop" : "unique"]}
            change={(v) => update(split ? "drop" : "unique", v)}
          />
        </div>
        {job.error && (
          <Alert>
            <AlertDescription>{job.error}</AlertDescription>
          </Alert>
        )}
        <TextPanes
          id={id}
          sourceLabel="Text"
          resultLabel={
            split ? "Parts (one per line)" : "Matches (one per line)"
          }
          source={source}
          change={change}
          result={String(job.result?.value || "")}
        />
      </div>
    </BenchFrame>
  )
}
