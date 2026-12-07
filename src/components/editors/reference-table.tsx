"use client"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table"
import { CopyButton } from "../copy-button"
export function ReferenceTable({
  cols,
  rows,
  copy = false,
}: {
  cols: string[]
  rows: string[][]
  copy?: boolean
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {cols.map((c) => (
            <TableHead key={c}>{c}</TableHead>
          ))}
          {copy && <TableHead />}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r, i) => (
          <TableRow key={i}>
            {r.map((v, j) => (
              <TableCell key={j}>{v}</TableCell>
            ))}
            {copy && (
              <TableCell>
                <CopyButton label={"Copy " + r[1]} text={r[1]} />
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
