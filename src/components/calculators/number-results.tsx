"use client"
import type { Reading } from "@/core/engines/worksheet"
import {
  Card,
  CardHeader,
  CardDescription,
  CardTitle,
  CardAction,
} from "../ui/card"
import { CopyButton } from "../copy-button"
export function NumberResults({
  rows,
  highlight = 1,
}: {
  rows: Reading[]
  highlight?: number
}) {
  return (
    <div className="worksheet-results">
      {rows.map(([k, v, d], i) => (
        <Card key={k} className={i < highlight ? "worksheet-primary" : ""}>
          <CardHeader>
            <CardDescription>{k}</CardDescription>
            <CardTitle>{v}</CardTitle>
            {d && <small>{d}</small>}
            <CardAction>
              <CopyButton label={"Copy " + k} text={v} />
            </CardAction>
          </CardHeader>
        </Card>
      ))}
    </div>
  )
}
