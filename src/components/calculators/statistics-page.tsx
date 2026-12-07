"use client"
import { useDeferredValue, useMemo, useState } from "react"
import { statisticsExample } from "@/core/engines/number-lab-specs"
import { describeNumbers } from "@/core/engines/descriptive-statistics"
import { useTextSource } from "../editors/use-text-source"
import { NumberResults } from "./number-results"
import { BenchFrame } from "../bench-frame"
import { Card, CardContent } from "../ui/card"
import { Field, FieldLabel } from "../ui/field"
import { Textarea } from "../ui/textarea"
import { Alert, AlertDescription } from "../ui/alert"
export function StatisticsPage({ id }: { id: string }) {
  const [s, S] = useState(statisticsExample),
    source = useTextSource(id, S),
    deferred = useDeferredValue(s),
    answer = useMemo(() => {
      try {
        return { data: describeNumbers(deferred) }
      } catch (e) {
        return { error: String(e instanceof Error ? e.message : e) }
      }
    }, [deferred]),
    d = answer.data
  return (
    <BenchFrame id={id} status={d?.status || "Enter numbers"}>
      <div className="worksheet-layout stats-workspace">
        <Card
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            e.stopPropagation()
            void source.load(e.dataTransfer.files[0])
          }}
        >
          <CardContent>
            <Field>
              <FieldLabel htmlFor="number-sample">Numbers</FieldLabel>
              <Textarea
                id="number-sample"
                value={s}
                onChange={(e) => {
                  source.cancel()
                  S(e.target.value)
                }}
              />
              <small>
                Separate with commas, spaces or new lines, or paste a
                spreadsheet column.
              </small>
            </Field>
            {source.notice && <p>{source.notice}</p>}
          </CardContent>
        </Card>
        <div>
          {d ? (
            <>
              <NumberResults rows={d.rows} highlight={2} />
              <Card className="stat-distribution">
                <strong>Distribution</strong>
                <div
                  className="stat-bars"
                  role="img"
                  aria-label={
                    "Histogram with bucket counts " + d.bins.join(", ")
                  }
                >
                  {d.bins.map((n, i) => (
                    <span
                      key={i}
                      title={n + " values"}
                      style={{
                        height:
                          Math.max(1, (100 * n) / Math.max(...d.bins)) + "%",
                      }}
                    />
                  ))}
                </div>
                <small>
                  {d.lo}
                  <span>{d.hi}</span>
                </small>
              </Card>
            </>
          ) : (
            <Alert>
              <AlertDescription>{answer.error}</AlertDescription>
            </Alert>
          )}
        </div>
      </div>
    </BenchFrame>
  )
}
