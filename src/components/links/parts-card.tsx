"use client"
import { Card } from "../ui/card"
import { Table, TableBody, TableCell, TableRow } from "../ui/table"
import { Badge } from "../ui/badge"
import { CopyButton } from "../copy-button"
import type { Pair } from "@/core/engines/url-tools"
export function PartsCard({
  label,
  rows,
  marked = [],
  copy = true,
}: {
  label: string
  rows: Pair[]
  marked?: boolean[]
  copy?: boolean
}) {
  return (
    <Card className="link-card">
      <strong>{label}</strong>
      <Table aria-label={label}>
        <TableBody>
          {rows.map(([k, v], i) => (
            <TableRow key={i}>
              <TableCell>
                {k} {marked[i] && <Badge variant="secondary">Tracking</Badge>}
              </TableCell>
              <TableCell>{v}</TableCell>
              {copy && (
                <TableCell>
                  <CopyButton label={"Copy " + (k || "value")} text={v} />
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  )
}
