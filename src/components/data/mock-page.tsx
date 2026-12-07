"use client"
import { useState } from "react"
import { Plus, Trash2 } from "lucide-react"
import { BenchFrame } from "../bench-frame"
import { useEditorModel } from "../editors/use-editor-model"
import {
  defaultSchema,
  fakeKinds,
  mockFormats,
  type MockField,
} from "@/core/engines/mock-specs"
import { MenuSelect } from "../menu-select"
import { Segments } from "../editors/codec-workspace"
import { Amount } from "../codes/controls"
import { ReferenceTable } from "../editors/reference-table"
import { Input } from "../ui/input"
import { Button } from "../ui/button"
import { Card } from "../ui/card"
import { CopyButton } from "../copy-button"
import { downloadResult } from "../pdf/use-document"
export function MockPage({ id }: { id: string }) {
  const { o, update, job, status } = useEditorModel(id),
    [fields, F] = useState(defaultSchema),
    r = job.result,
    rows: Record<string, unknown>[] = JSON.parse(
      String(r?.metrics?.preview || "[]"),
    ),
    put = (ls: MockField[]) => {
      F(ls)
      update("schema", JSON.stringify(ls))
    },
    set = (i: number, v: Partial<MockField>) =>
      put(fields.map((f, j) => (i === j ? { ...f, ...v } : f))),
    cols = fields.map((v) => v.name)
  return (
    <BenchFrame
      id={id}
      status={status}
      commands={
        <>
          <CopyButton text={String(r?.value || "")} label="Copy dataset" />
          <Button
            disabled={!r}
            size="sm"
            onClick={() => r && downloadResult(r.value, r.mime, r.filename)}
          >
            Download .{String(o.format).toLowerCase()}
          </Button>
        </>
      }
      inspector={
        <aside aria-label="Dataset options" className="bench-inspector p-4">
          <div className="grid gap-4">
            <h2>Rows</h2>
            <Segments
              label="Rows"
              choices={["10", "100", "1,000", "10,000"]}
              value={Number(o.count).toLocaleString("en-US")}
              change={(v) => update("count", Number(v.replaceAll(",", "")))}
            />
            <Amount
              label="Custom count"
              min={1}
              max={50000}
              value={Number(o.count)}
              change={(v) => update("count", v)}
            />
            <Button
              variant="outline"
              onClick={() =>
                update(
                  "seed",
                  crypto.getRandomValues(new Uint32Array(1))[0] >>> 1,
                )
              }
            >
              New random values
            </Button>
            <Segments
              caption
              label="Export"
              choices={mockFormats}
              value={String(o.format)}
              change={(v) => update("format", v)}
            />
          </div>
        </aside>
      }
    >
      <div className="grid content-start gap-4 p-4">
        <Card className="p-4">
          <h2>Schema</h2>
          {fields.map((f, i) => (
            <div
              className="grid items-end gap-2 border-b py-2 md:grid-cols-3"
              key={i}
            >
              <Input
                aria-label={"Field " + (i + 1) + " name"}
                value={f.name}
                onChange={(e) => set(i, { name: e.target.value })}
              />
              <MenuSelect
                label={"Field " + (i + 1) + " type"}
                options={fakeKinds}
                value={f.kind}
                change={(kind) =>
                  set(i, {
                    kind,
                    ...(kind === "One of…" && !f.value
                      ? { value: "one, two" }
                      : {}),
                  })
                }
              />
              <div className="flex items-center gap-1">
                <MenuSelect
                  label={"Field " + (i + 1) + " null frequency"}
                  options={["Never null", "10% null", "30% null"]}
                  value={f.nulls ? f.nulls + "% null" : "Never null"}
                  change={(v) => set(i, { nulls: parseInt(v) || 0 })}
                />
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={"Remove field " + (i + 1)}
                  onClick={() => put(fields.filter((_, j) => i !== j))}
                >
                  <Trash2 />
                </Button>
              </div>
              {f.kind.endsWith("(range)") &&
                ["min", "max"].map((k) => (
                  <Input
                    key={k}
                    aria-label={f.name + " " + k}
                    type="number"
                    value={f[k as "min"] ?? (k === "min" ? 0 : 100)}
                    onChange={(e) => set(i, { [k]: Number(e.target.value) })}
                  />
                ))}
              {["Constant", "One of…"].includes(f.kind) && (
                <Input
                  aria-label={f.name + " values"}
                  value={f.value || ""}
                  onChange={(e) => set(i, { value: e.target.value })}
                />
              )}
            </div>
          ))}
          <Button
            variant="outline"
            onClick={() =>
              put([
                ...fields,
                { name: "field" + (fields.length + 1), kind: "Word", nulls: 0 },
              ])
            }
          >
            <Plus />
            Add field
          </Button>
        </Card>
        {job.error && <p role="alert">{job.error}</p>}
        <Card className="p-4">
          <h2>Preview (first 8 rows)</h2>
          <ReferenceTable
            cols={cols}
            rows={rows.map((row) =>
              cols.map((k) =>
                row[k] === null ? "null" : String(row[k] ?? ""),
              ),
            )}
          />
        </Card>
      </div>
    </BenchFrame>
  )
}
