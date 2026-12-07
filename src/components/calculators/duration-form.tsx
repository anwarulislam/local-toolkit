"use client"
import { Plus, Minus, X } from "lucide-react"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import type { Term } from "@/core/engines/time-duration"
export function DurationForm({
  value,
  change,
}: {
  value: string
  change: (s: string) => void
}) {
  const terms: Term[] = JSON.parse(value),
    set = (t: Term[]) => change(JSON.stringify(t)),
    item = (i: number, patch: Partial<Term>) =>
      set(terms.map((v, j) => (i === j ? { ...v, ...patch } : v)))
  return (
    <>
      <small>
        Enter durations as 1:30:00, 1:30 (min:sec), 1h 30m 10s, 2d, or a plain
        number of minutes.
      </small>
      {terms.map((t, i) => (
        <div className="cal-term" key={i}>
          <Button
            size="icon-sm"
            variant={t.sign === 1 ? "outline" : "secondary"}
            aria-label={
              (t.sign === 1
                ? "Add (click to subtract)"
                : "Subtract (click to add)") +
              " duration " +
              (i + 1)
            }
            onClick={() => item(i, { sign: -t.sign })}
          >
            {t.sign === 1 ? <Plus /> : <Minus />}
          </Button>
          <Input
            aria-label={"Duration " + (i + 1)}
            value={t.text}
            onChange={(e) => item(i, { text: e.target.value })}
          />
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={"Remove duration " + (i + 1)}
            onClick={() => set(terms.filter((_, j) => j !== i))}
          >
            <X />
          </Button>
        </div>
      ))}
      <Button
        variant="outline"
        disabled={terms.length >= 200}
        onClick={() => set([...terms, { sign: 1, text: "" }])}
      >
        <Plus /> Add duration
      </Button>
    </>
  )
}
