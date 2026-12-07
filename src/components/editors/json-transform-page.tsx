"use client"
import { useState } from "react"
import { BenchFrame } from "../bench-frame"
import { MenuSelect } from "../menu-select"
import { Input } from "../ui/input"
import { Label } from "../ui/label"
import { Alert, AlertDescription } from "../ui/alert"
import { Segments } from "./codec-workspace"
import { TextPanes } from "./text-panes"
import { useTextJob } from "./use-text-job"
import {
  jsonRoutes,
  transformNames,
  transformSample,
} from "@/core/engines/json-tools-specs"
import type { Options } from "@/core/types"
export function JsonTransformPage({ id }: { id: string }) {
  const [o, set] = useState<Options>({
      operation: jsonRoutes[id],
      separator: ".",
      indent: "2",
      path: "$.store.book[?(@.price < 10)].title",
    }),
    [text, change] = useState(() => transformSample(jsonRoutes[id])),
    mode = String(o.operation),
    job = useTextJob("json-flatten", text, o),
    setOpt = (k: string, v: string) => set((prev) => ({ ...prev, [k]: v })),
    source = mode === "Escape as string" ? "Text" : "JSON",
    result =
      mode === "To TypeScript"
        ? "TypeScript"
        : mode === "JSONPath query"
          ? "Matches"
          : mode === "Unescape string"
            ? "Text"
            : "Result"
  return (
    <BenchFrame
      id={id}
      status={job.error || String(job.result?.metrics?.status || "Ready")}
    >
      <div className="editor-workspace">
        <div className="editor-toolbar">
          <div className="editor-segments">
            <Label htmlFor="json-operation">Operation</Label>
            <MenuSelect
              id="json-operation"
              label="Operation"
              options={transformNames}
              value={mode}
              change={(v) => setOpt("operation", v)}
            />
          </div>
          {["Flatten", "Unflatten"].includes(mode) && (
            <Segments
              caption
              label="Separator"
              choices={["a.b", "a_b", "a/b"]}
              value={"a" + o.separator + "b"}
              change={(v) => setOpt("separator", v[1])}
            />
          )}
          {mode === "JSONPath query" && (
            <div className="grid gap-1">
              <Label htmlFor="json-path-query">JSONPath</Label>
              <Input
                id="json-path-query"
                value={String(o.path)}
                onChange={(e) => setOpt("path", e.target.value)}
              />
              <small>
                Supports properties, descendants, wildcards, indices, slices and
                filters.
              </small>
            </div>
          )}
          {["Flatten", "Unflatten", "Sort keys", "JSONPath query"].includes(
            mode,
          ) && (
            <Segments
              caption
              label="Indent"
              value={String(o.indent)}
              choices={["2", "4"]}
              change={(v) => setOpt("indent", v)}
            />
          )}
        </div>
        {job.error && (
          <Alert>
            <AlertDescription>{job.error}</AlertDescription>
          </Alert>
        )}
        <TextPanes
          id={id}
          sourceLabel={source}
          resultLabel={result}
          source={text}
          result={String(job.result?.value ?? "")}
          change={change}
        />
      </div>
    </BenchFrame>
  )
}
