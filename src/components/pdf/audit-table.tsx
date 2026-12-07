import {
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TableHeader,
} from "../ui/table"
import { Card } from "../ui/card"
export function AuditTable({
  title,
  head,
  rows,
  empty,
}: {
  title: string
  head: string[]
  rows: (string | number)[][]
  empty: string
}) {
  return (
    <Card className="overflow-auto py-2">
      <Table aria-label={title}>
        <TableHeader>
          <TableRow>
            {head.map((c) => (
              <TableHead key={c}>{c}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length ? (
            rows.map((r, n) => (
              <TableRow key={n}>
                {r.map((c, i) => (
                  <TableCell key={i}>{c}</TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={head.length}>{empty}</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </Card>
  )
}
