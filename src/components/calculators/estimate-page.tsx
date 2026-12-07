"use client"
import { useEditorModel } from "../editors/use-editor-model"
import { BenchFrame } from "../bench-frame"
import { Card } from "../ui/card"
import { Button } from "../ui/button"
import { Progress } from "../ui/progress"
import { EstimateForm } from "./estimate-forms"
import { ReferenceTable } from "../editors/reference-table"
import { downloadResult } from "../pdf/use-document"
type Report = {
  cards: Record<string, string>
  notes: Record<string, string>
  share: number
  columns: string[]
  rows: number[][]
}
export function EstimatePage({ id }: { id: string }) {
  const { o, set, job, status } = useEditorModel(id),
    r: Report | null = job.result ? JSON.parse(String(job.result.value)) : null,
    compound = id === "compound-interest",
    health = id === "bmi-calculator" || id === "calorie-calculator"
  return (
    <BenchFrame id={id} status={status}>
      <div className="worksheet-layout">
        <div className="grid content-start gap-3">
          <EstimateForm id={id} o={o} change={set} />
          <small>
            {health
              ? id === "bmi-calculator"
                ? "For adults 20 and older. BMI is a screening measure and cannot assess individual health or body composition."
                : "Adult Mifflin–St Jeor estimates vary between people. These figures are not a personal diet prescription."
              : "Illustrative estimates. Actual rates, fees, taxes and payment dates may differ."}
          </small>
        </div>
        <div className="grid min-w-0 content-start gap-3">
          {job.error && <p role="alert">{job.error}</p>}
          {r && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                {Object.entries(r.cards).map(([k, v]) => (
                  <Card key={k} className="p-4">
                    <small>{k}</small>
                    <strong className="text-xl">{v}</strong>
                    <span>{r.notes[k]}</span>
                  </Card>
                ))}
              </div>
              {r.columns.length > 0 && (
                <>
                  <Card className="p-4">
                    <h2>{compound ? "Growth" : "Principal vs interest"}</h2>
                    {compound ? (
                      <svg
                        viewBox="0 0 400 115"
                        role="img"
                        aria-label="Contributions and balance by year"
                      >
                        {[2, 1].map((ix, i) => {
                          const max = Math.max(
                            1,
                            ...r.rows.map((v) => Math.max(v[1], v[2])),
                          )
                          return (
                            <polyline
                              key={ix}
                              stroke={
                                i ? "var(--primary)" : "var(--muted-foreground)"
                              }
                              fill="none"
                              strokeWidth="2"
                              points={r.rows
                                .map((v, j) =>
                                  [
                                    (j * 398) / Math.max(1, r.rows.length - 1),
                                    112 - (108 * v[ix]) / max,
                                  ].join(","),
                                )
                                .join(" ")}
                            />
                          )
                        })}
                      </svg>
                    ) : (
                      <>
                        <Progress value={100 * r.share} />
                        <small>
                          Principal {Math.round(100 * r.share)}% · Interest{" "}
                          {100 - Math.round(100 * r.share)}%
                        </small>
                      </>
                    )}
                  </Card>
                  <Card className="p-4">
                    <div className="flex items-center justify-between">
                      <h2>
                        {compound
                          ? "Year-by-year balance"
                          : "Amortization schedule"}
                      </h2>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          downloadResult(
                            [
                              r.columns.join(","),
                              ...r.rows.map((row) =>
                                row
                                  .map((v, i) => (i ? v.toFixed(2) : v))
                                  .join(","),
                              ),
                            ].join("\n"),
                            "text/csv",
                            id + ".csv",
                          )
                        }
                      >
                        CSV
                      </Button>
                    </div>
                    <div className="max-h-96 overflow-auto">
                      <ReferenceTable
                        cols={r.columns}
                        rows={r.rows.map((row) =>
                          row.map((v, i) =>
                            i
                              ? v.toLocaleString("en-US", {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })
                              : String(v),
                          ),
                        )}
                      />
                    </div>
                  </Card>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </BenchFrame>
  )
}
