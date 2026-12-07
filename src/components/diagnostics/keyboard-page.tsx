"use client"
import { useState, useEffect } from "react"
import { inspectKey } from "@/core/engines/diagnostics"
import { BenchFrame } from "../bench-frame"
import { Card } from "../ui/card"
import { Kbd, KbdGroup } from "../ui/kbd"
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from "../ui/table"
export function KeyboardPage() {
  const [keys, K] = useState<ReturnType<typeof inspectKey>[]>([]),
    [mod, M] = useState("Ctrl")
  useEffect(() => {
    M(/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl")
    const press = (e: KeyboardEvent) => {
      if (
        document.querySelector(
          '[role="dialog"],[data-slot="popover-content"]',
        ) ||
        (e.target instanceof Element &&
          e.target.closest('input,textarea,[contenteditable="true"]'))
      )
        return
      const entry = inspectKey(e)
      K((v) => [entry, ...v].slice(0, 30))
    }
    window.addEventListener("keydown", press)
    return () => window.removeEventListener("keydown", press)
  }, [])
  const k = keys[0],
    shortcuts: [string[], string][] = [
      [[mod, "K"], "Search everything"],
      [[mod, "V"], "Paste a file or text"],
      [[mod, "Z"], "Undo a screenshot edit"],
      [[mod, "Shift", "Z"], "Redo a screenshot edit"],
      [["Esc"], "Close a dialog or submenu"],
      [["↑", "↓", "Enter"], "Navigate search results"],
      [["V", "A", "T", "R", "H", "X", "P"], "Select a Screenshot Studio tool"],
    ]
  return (
    <BenchFrame
      id="keyboard-tester"
      status={
        k
          ? "event.key = " +
            JSON.stringify(k.key) +
            " · event.code = " +
            JSON.stringify(k.code)
          : "Press any key"
      }
    >
      <div className="mx-auto grid max-w-5xl gap-4 p-5">
        <Card className="items-center gap-4 p-6">
          <Kbd className="h-auto p-4 text-xl">
            {k ? (k.key === " " ? "Space" : k.key) : "Press a key"}
          </Kbd>
          {k && (
            <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-4">
              {[
                ["event.key", JSON.stringify(k.key)],
                ["event.code", JSON.stringify(k.code)],
                ["keyCode (legacy)", k.keyCode],
                ["Location", k.location],
              ].map(([name, v]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </Card>
        <Card className="gap-2 p-4">
          <h2>Recent keys</h2>
          <Table aria-label="Key log">
            <TableHeader>
              <TableRow>
                {["Key", "Code", "Modifiers"].map((v) => (
                  <TableHead key={v}>{v}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {keys.map((v, i) => (
                <TableRow key={i}>
                  <TableCell>
                    <Kbd>{v.key === " " ? "Space" : v.key}</Kbd>
                  </TableCell>
                  <TableCell>{v.code}</TableCell>
                  <TableCell>{v.modifiers}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
        <Card className="gap-2 p-4">
          <h2>Shortcuts in this app</h2>
          <Table aria-label="App shortcuts">
            <TableHeader>
              <TableRow>
                <TableHead>Keys</TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shortcuts.map(([seq, label]) => (
                <TableRow key={label}>
                  <TableCell>
                    <KbdGroup>
                      {seq.map((v) => (
                        <Kbd key={v}>{v}</Kbd>
                      ))}
                    </KbdGroup>
                  </TableCell>
                  <TableCell>{label}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </div>
    </BenchFrame>
  )
}
