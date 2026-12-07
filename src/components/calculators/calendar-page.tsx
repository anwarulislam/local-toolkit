"use client"
import { useEffect, useState } from "react"
import Link from "next/link"
import { BenchFrame } from "../bench-frame"
import { calendarDefaults, calendarRows } from "@/core/engines/calendar"
import { calInputs } from "@/core/engines/calendar-specs"
import { NumberResults } from "./number-results"
import { DurationForm } from "./duration-form"
import { Card, CardContent } from "../ui/card"
import { Input } from "../ui/input"
import { Textarea } from "../ui/textarea"
import { Field, FieldLabel } from "../ui/field"
import { Alert, AlertDescription } from "../ui/alert"
import type { Options } from "@/core"
export function CalendarPage({ id }: { id: string }) {
  const [now, N] = useState<Date | null>(null),
    [o, O] = useState<Options | null>(null),
    live = id === "relative-time" || id === "countdown-timer"
  useEffect(() => {
    const d = new Date()
    N(d)
    O(calendarDefaults(id, d))
    if (live) {
      const timer = setInterval(() => N(new Date()), 1000)
      return () => clearInterval(timer)
    }
  }, [id, live])
  let result: ReturnType<typeof calendarRows> = [],
    error = ""
  if (o && now)
    try {
      result = calendarRows(id, o, now)
    } catch (e) {
      error = e instanceof Error ? e.message : "Invalid date."
    }
  const change = (k: string, v: string) => O((p) => ({ ...p, [k]: v })),
    countdown = id === "countdown-timer",
    diff = id === "date-difference" || id === "add-days",
    status = result[0]
      ? id === "date-difference"
        ? result[1][1] + " days"
        : id === "working-days"
          ? result[0][1] + " working days (inclusive)"
          : id === "week-number"
            ? "ISO week " +
              result[0][1].slice(1) +
              " of " +
              result[0][2]?.split("-")[0]
            : id === "add-days"
              ? result[0][2] || result[0][1]
              : result[0][0] + " · " + result[0][1]
      : "Enter a date"
  return (
    <BenchFrame id={id} status={status}>
      <div
        className={
          "worksheet-layout calendar-workspace " +
          (id === "iso-8601-formatter" ? "calendar-format" : "")
        }
      >
        <Card>
          <CardContent className="grid gap-4">
            {diff && (
              <nav className="draw-tabs" aria-label="Date calculation">
                <Link
                  href="/tools/date-difference/"
                  aria-current={id === "date-difference" ? "page" : undefined}
                >
                  Days between
                </Link>
                <Link
                  href="/tools/add-days/"
                  aria-current={id === "add-days" ? "page" : undefined}
                >
                  Add / subtract days
                </Link>
              </nav>
            )}
            {o &&
              (id === "time-calculator" ? (
                <DurationForm
                  value={String(o.terms)}
                  change={(s) => change("terms", s)}
                />
              ) : (
                <div
                  className={
                    "calendar-fields " +
                    (id === "working-days" ? "working-fields" : "")
                  }
                >
                  {calInputs[id].map((f) => (
                    <Field key={f.key}>
                      {id === "week-number" && f.key === "year" && (
                        <small>Week → dates</small>
                      )}
                      <FieldLabel htmlFor={"cal-" + f.key}>
                        {f.label}
                      </FieldLabel>
                      {f.type === "textarea" ? (
                        <Textarea
                          id={"cal-" + f.key}
                          value={String(o[f.key])}
                          onChange={(e) => change(f.key, e.target.value)}
                        />
                      ) : (
                        <Input
                          id={"cal-" + f.key}
                          type={f.type}
                          value={String(o[f.key])}
                          onChange={(e) => change(f.key, e.target.value)}
                        />
                      )}
                      {f.hint && <small>{f.hint}</small>}
                    </Field>
                  ))}
                </div>
              ))}
          </CardContent>
        </Card>
        <div>
          {error ? (
            <Alert>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : countdown && result[0] ? (
            <>
              <Card className="cal-countdown">
                <strong>{result[0][0]}</strong>
                <div>
                  {result[0][1].split(" ").map((n, i) => (
                    <span key={i}>
                      <b>{n}</b>
                      {["days", "hours", "minutes", "seconds"][i]}
                    </span>
                  ))}
                </div>
              </Card>
              <NumberResults rows={result.slice(1)} highlight={0} />
            </>
          ) : (
            <NumberResults rows={result} />
          )}
        </div>
      </div>
    </BenchFrame>
  )
}
