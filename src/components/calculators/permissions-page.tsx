"use client"
import { useState } from "react"
import { bitsToSymbol, parsePerm } from "@/core/engines/network"
import { useEditorModel } from "../editors/use-editor-model"
import { BenchFrame } from "../bench-frame"
import { ToolInput, TextResult } from "../editors/tool-form"
import { CleanCheck } from "../editors/cleaner-page"
import { Button } from "../ui/button"
import { Card } from "../ui/card"
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "../ui/table"
import { Checkbox } from "../ui/checkbox"
const presets = [
  "644 · Files",
  "755 · Scripts & folders",
  "600 · Private keys",
  "700 · Private folders",
  "775 · Shared folders",
  "1777 · /tmp",
]
export function ChmodPage({ id }: { id: string }) {
  const { source, change, o, update, job, status } = useEditorModel(id),
    [symbol, Y] = useState("rwxr-xr-x"),
    d = job.result ? JSON.parse(String(job.result.value)) : null,
    valid = /^[0-7]{1,4}$/.test(source),
    n = valid ? parseInt(source, 8) : 0,
    set = (m: string) => {
      change(m)
      try {
        Y(bitsToSymbol(parsePerm(m)))
      } catch {}
    },
    flip = (b: number) => set((n ^ b).toString(8).padStart(3, "0"))
  return (
    <BenchFrame id={id} status={status}>
      <div className="worksheet-layout">
        <Card className="audio-card">
          <Table>
            <TableHeader>
              <TableRow>
                {["", "Read", "Write", "Execute", "Octal"].map((h) => (
                  <TableHead key={h}>{h}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {["Owner", "Group", "Others"].map((v, i) => (
                <TableRow key={v}>
                  <TableCell>{v}</TableCell>
                  {[4, 2, 1].map((x, j) => (
                    <TableCell key={x}>
                      <Checkbox
                        aria-label={v + " " + ["read", "write", "execute"][j]}
                        checked={!!(n & (x << (6 - 3 * i)))}
                        onCheckedChange={() => flip(x << (6 - i * 3))}
                      />
                    </TableCell>
                  ))}
                  <TableCell>{(n >> (6 - 3 * i)) & 7}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="flex gap-3">
            {["setuid", "setgid", "sticky"].map((v, i) => (
              <CleanCheck
                label={v}
                key={v}
                v={!!(n & (1 << (11 - i)))}
                set={() => flip(1 << (11 - i))}
              />
            ))}
          </div>
          <ToolInput label="Octal" value={source} change={set} />
          <ToolInput
            label="Symbolic"
            value={symbol}
            change={(v) => {
              Y(v)
              try {
                change(parsePerm(v).toString(8).padStart(3, "0"))
              } catch {
                change("")
              }
            }}
          />
          <div className="flex flex-wrap gap-2">
            {presets.map((v) => (
              <Button
                key={v}
                size="sm"
                variant="outline"
                onClick={() => set(v.split(" ")[0])}
              >
                {v}
              </Button>
            ))}
          </div>
        </Card>
        <div className="grid content-start gap-3">
          <Card className="p-4">
            <ToolInput
              label="File"
              value={String(o.file)}
              change={(v) => update("file", v)}
            />
          </Card>
          <TextResult title="Command" text={d?.Command || ""} />
          <Card className="p-4">
            <ToolInput
              label="Apply a chmod expression"
              value={String(o.expr)}
              change={(v) => update("expr", v)}
            />
            {d?.expression && (
              <div>
                {source} → {d.expression} (
                {bitsToSymbol(parseInt(d.expression, 8))}){" "}
                <Button size="sm" onClick={() => set(d.expression)}>
                  Use
                </Button>
              </div>
            )}
            <ToolInput
              label="umask"
              value={String(o.mask)}
              change={(v) => update("mask", v)}
            />
            {d?.files && (
              <span>
                New files {d.files} · folders {d.folders}
              </span>
            )}
          </Card>
        </div>
      </div>
    </BenchFrame>
  )
}
