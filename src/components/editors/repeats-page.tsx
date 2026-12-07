"use client"
import { useState } from "react"
import { BenchFrame } from "../bench-frame"
import { Field, FieldLabel } from "../ui/field"
import { Input } from "../ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table"
import { Segments } from "./codec-workspace"
import { TextPanes } from "./text-panes"
import { useTextJob } from "./use-text-job"
import { CleanCheck } from "./cleaner-page"
import { repeatSample } from "@/core/engines/clean-specs"
export function RepeatsPage({ id }: { id: string }) {
  const [o, O] = useState({
      mode: id === "duplicate-word-finder" ? "Words" : "Phrases",
      words: 2,
      length: 3,
      common: true,
    }),
    [s, S] = useState(repeatSample),
    job = useTextJob("repeated-phrase-finder", s, o),
    r = job.result,
    words = o.mode === "Words",
    rows: [string, number][] = JSON.parse(String(r?.metrics?.Rows || "[]")),
    doubled: string[] = JSON.parse(String(r?.metrics?.Doubled || "[]"))
  return (
    <BenchFrame
      id={id}
      status={job.error || String(r?.metrics?.status || "Ready")}
    >
      <div className="editor-workspace">
        <div className="editor-toolbar">
          <Segments
            label="Mode"
            choices={["Words", "Phrases"]}
            value={o.mode}
            change={(mode) => O((p) => ({ ...p, mode }))}
          />
          {words && (
            <CleanCheck
              label="Ignore common words (the, and, of…)"
              v={o.common}
              set={(common) => O((p) => ({ ...p, common }))}
            />
          )}
          <Field orientation="horizontal" className="w-auto">
            <FieldLabel htmlFor="repeat-min">
              {words ? "Min length" : "Min words"}
            </FieldLabel>
            <Input
              id="repeat-min"
              type="number"
              min={words ? 1 : 2}
              max={words ? 20 : 8}
              value={words ? o.length : o.words}
              onChange={(e) =>
                O((p) => ({
                  ...p,
                  [words ? "length" : "words"]: +e.target.value,
                }))
              }
            />
          </Field>
        </div>
        <TextPanes
          id={id}
          sourceLabel="Text"
          resultLabel={words ? "Repeated words" : "Repeated phrases"}
          source={s}
          change={S}
          result={String(r?.value || "")}
          hideResultText
        >
          {job.error && <p role="alert">{job.error}</p>}
          {doubled.length > 0 && (
            <p>
              Doubled words · {doubled.map((v) => "“" + v + "”").join(", ")}
            </p>
          )}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Count</TableHead>
                <TableHead>{words ? "Word" : "Phrase"}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(([v, n]) => (
                <TableRow key={v}>
                  <TableCell>{n}</TableCell>
                  <TableCell>{v}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TextPanes>
      </div>
    </BenchFrame>
  )
}
