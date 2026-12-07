"use client"
import { useState, useRef, useEffect } from "react"
import dynamic from "next/dynamic"
import { BenchFrame } from "../bench-frame"
import { useEditorModel } from "../editors/use-editor-model"
import { useTextSource } from "../editors/use-text-source"
import { FilePicker } from "../file-picker"
import { Input } from "../ui/input"
import { Button } from "../ui/button"
import { Badge } from "../ui/badge"
import { Card } from "../ui/card"
import { Segments } from "../editors/codec-workspace"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table"
import { GridInspector } from "./grid-inspector"
import type { GridReport } from "./grid-types"
import type { TableOp } from "@/core/engines/data-grid-specs"
import { gridViews } from "@/core/engines/data-grid-specs"
import { downloadResult } from "../pdf/use-document"
const Chart = dynamic(() => import("./grid-chart").then((v) => v.GridChart), {
  ssr: false,
})
export function GridPage({ id }: { id: string }) {
  const { source, change, o, set, update, job, status } = useEditorModel(id),
    [name, N] = useState("Dataset"),
    [index, I] = useState(-1),
    [last, L] = useState<GridReport | null>(null),
    file = useTextSource(id, change),
    r = job.result,
    ops: TableOp[] = JSON.parse(String(o.ops)),
    picker = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (r) L(JSON.parse(String(r.metrics?.report)))
  }, [r])
  const d = source ? last : null,
    act = (op: TableOp) =>
      set((p) => ({ ...p, ops: JSON.stringify([...ops, op]), page: 0 })),
    download = () => {
      if (r)
        downloadResult(
          r.value,
          r.mime,
          (name.replace(/\.[^.]+$/, "") || "dataset") +
            "." +
            String(o.format).toLowerCase(),
        )
    },
    open = (fs: File[]) => {
      if (fs[0]) {
        N(fs[0].name)
        I(-1)
        L(null)
        set((p) => ({
          ...p,
          ops: "[]",
          filters: "[]",
          query: "",
          sort: -1,
          page: 0,
        }))
        void file.load(fs[0])
      }
    }
  const props = d ? { d, o, update, index, pick: I, action: act } : null
  return (
    <BenchFrame
      id={id}
      status={file.notice || (source ? status : "Open a CSV or TSV file")}
      commands={
        source && (
          <>
            <Button
              size="sm"
              variant="outline"
              disabled={!ops.length}
              onClick={() => update("ops", JSON.stringify(ops.slice(0, -1)))}
            >
              Undo
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => picker.current?.click()}
            >
              Open…
            </Button>
            <Button size="sm" disabled={!r} onClick={download}>
              Export
            </Button>
          </>
        )
      }
      inspector={props && <GridInspector {...props} download={download} />}
    >
      <Input
        ref={picker}
        type="file"
        hidden
        aria-label="Replace dataset"
        accept=".csv,.tsv"
        onChange={(e) => {
          open(Array.from(e.target.files || []))
          e.target.value = ""
        }}
      />
      {!source ? (
        <FilePicker
          label="Open local dataset"
          title="Drop a CSV or TSV file"
          description="Inspect column types, missing values and duplicates."
          accept=".csv,.tsv,text/csv"
          onFiles={open}
        />
      ) : (
        <div className="grid content-start gap-3 p-4">
          <div className="flex flex-wrap gap-2">
            <b>{name}</b>
            {d &&
              [
                d.total + " rows",
                d.cols.length + " columns",
                "Missing values: " +
                  ((100 * d.missing) / (d.total * d.cols.length || 1)).toFixed(
                    1,
                  ) +
                  "%",
                "Duplicates: " + d.duplicates,
                "Delimiter: " + d.delimiter,
              ].map((v) => (
                <Badge variant="secondary" key={v}>
                  {v}
                </Badge>
              ))}
          </div>
          <div className="editor-toolbar">
            <Segments
              label="Dataset view"
              choices={gridViews}
              value={String(o.view)}
              change={(v) => update("view", v)}
            />
            <Input
              className="max-w-xs"
              aria-label="Search all columns"
              placeholder="Search all columns"
              value={String(o.query)}
              onChange={(e) =>
                set((p) => ({ ...p, query: e.target.value, page: 0 }))
              }
            />
          </div>
          {job.error && <p role="alert">{job.error}</p>}
          {d &&
            (o.view === "Chart" ? (
              <Chart d={d} o={o} update={update} />
            ) : o.view === "Columns" ? (
              <div className="grid gap-3 md:grid-cols-2">
                {d.stats.map((st, i) => (
                  <Card key={i} className="p-3">
                    <Button variant="ghost" onClick={() => I(i)}>
                      {st.name}
                    </Button>
                    <Badge>{st.type}</Badge>
                    <span>
                      {st.unique} unique ·{" "}
                      {((100 * st.missing) / (d.count || 1)).toFixed(1)}%
                      missing
                    </span>
                    {st.mean !== undefined ? (
                      <code>
                        min {st.min} · mean {+st.mean.toPrecision(5)} · max{" "}
                        {st.max}
                      </code>
                    ) : (
                      st.top.map(([v, n]) => (
                        <div key={v} className="flex justify-between gap-2">
                          <span>{v}</span>
                          <span>{n}</span>
                        </div>
                      ))
                    )}
                  </Card>
                ))}
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>#</TableHead>
                      {d.cols.map((v, i) => (
                        <TableHead key={i}>
                          <Button
                            variant={i === index ? "secondary" : "ghost"}
                            size="sm"
                            onClick={() => I(i)}
                            aria-label={v + ": column details"}
                          >
                            {v} <small>{d.stats[i]?.type}</small>
                          </Button>
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            aria-label={"Sort by " + v}
                            onClick={() =>
                              set((p) => ({
                                ...p,
                                sort: i,
                                desc: p.sort === i ? !p.desc : false,
                              }))
                            }
                          >
                            ↕
                          </Button>
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {d.rows.map((row, i) => (
                      <TableRow key={i}>
                        <TableCell>{Number(o.page) * 100 + i + 1}</TableCell>
                        {row.map((v, j) => (
                          <TableCell key={j}>{v}</TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {d.count > 100 && (
                  <div className="flex gap-2">
                    <Button
                      disabled={!o.page}
                      onClick={() => update("page", Number(o.page) - 1)}
                    >
                      Previous
                    </Button>
                    <Button
                      disabled={(Number(o.page) + 1) * 100 >= d.count}
                      onClick={() => update("page", Number(o.page) + 1)}
                    >
                      Next
                    </Button>
                  </div>
                )}
              </>
            ))}
        </div>
      )}
    </BenchFrame>
  )
}
