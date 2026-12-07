import type { ColumnSummary } from "@/core/engines/data-grid"
import type { Options, Option } from "@/core/types"
import type { TableOp } from "@/core/engines/data-grid-specs"
export type GridReport = {
  cols: string[]
  stats: ColumnSummary[]
  rows: string[][]
  total: number
  count: number
  missing: number
  duplicates: number
  delimiter: string
  chart: [string, number][]
  points: number[][]
  bins: [string, number][]
}
export type GridProps = {
  d: GridReport
  o: Options
  update: (k: string, v: Option) => void
  index: number
  pick: (v: number) => void
  action: (v: TableOp) => void
}
