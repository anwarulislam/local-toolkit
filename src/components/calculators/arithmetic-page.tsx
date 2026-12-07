"use client"
import { useState } from "react"
import { numberRows } from "@/core/engines/number-lab"
import { BenchFrame } from "../bench-frame"
import { NumberResults } from "./number-results"
import { Field, FieldLabel } from "../ui/field"
import { Input } from "../ui/input"
import { Card, CardContent } from "../ui/card"
import { MenuSelect } from "../menu-select"
import { Alert, AlertDescription } from "../ui/alert"
import { useTextSource } from "../editors/use-text-source"
export function ArithmeticPage({ id }: { id: string }) {
  const frac = id === "fraction-calculator",
    [s, S] = useState(frac ? "3/4" : "97"),
    [b, B] = useState("2/3"),
    [op, P] = useState("+"),
    source = useTextSource(id, S)
  let rows: ReturnType<typeof numberRows> = [],
    error = ""
  try {
    rows = numberRows(id, s, { operation: op, second: b })
  } catch (e) {
    error = e instanceof Error ? e.message : "Invalid input."
  }
  return (
    <BenchFrame
      id={id}
      status={rows[0] ? rows[0][0] + ": " + rows[0][1] : "Enter a valid number"}
    >
      <div className="worksheet-layout">
        <Card>
          <CardContent className="grid gap-4">
            <Field>
              <FieldLabel htmlFor="arithmetic">
                {frac ? "First fraction" : "Number"}
              </FieldLabel>
              <Input
                id="arithmetic"
                value={s}
                onChange={(e) => {
                  source.cancel()
                  S(e.target.value)
                }}
              />
              {frac && <small>e.g. 3/4, 1 1/2, 0.25</small>}
            </Field>
            {frac && (
              <>
                <Field>
                  <FieldLabel htmlFor="operation">Operation</FieldLabel>
                  <MenuSelect
                    id="operation"
                    label="Operation"
                    options={["+", "−", "×", "÷"]}
                    value={op}
                    change={P}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="arith-b">Second fraction</FieldLabel>
                  <Input
                    id="arith-b"
                    value={b}
                    onChange={(e) => B(e.target.value)}
                  />
                </Field>
              </>
            )}
            {source.notice && <small>{source.notice}</small>}
          </CardContent>
        </Card>
        {error ? (
          <Alert>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : (
          <NumberResults rows={rows} />
        )}
      </div>
    </BenchFrame>
  )
}
