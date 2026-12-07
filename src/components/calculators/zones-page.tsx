"use client"
import { useEffect, useState } from "react"
import { useEditorModel } from "../editors/use-editor-model"
import { BenchFrame } from "../bench-frame"
import { Segments } from "../editors/codec-workspace"
import { Input } from "../ui/input"
import { Button } from "../ui/button"
import { Card } from "../ui/card"
import { ZoneSelect, WallInput } from "./zone-fields"
import { CopyButton } from "../copy-button"
import { wallInput, wallDate } from "@/core/engines/time-zone"
import { units } from "@/core/engines/time-zone-specs"
import { CronPage } from "./cron-page"
export function ZonesPage({ id }: { id: string }) {
  return id === "cron-helper" ? <CronPage id={id} /> : <TimeWorkspace id={id} />
}
function TimeWorkspace({ id }: { id: string }) {
  const { source, change, job, status, o, update } = useEditorModel(id),
    stamp = ["unix-timestamp", "timestamp-converter"].includes(id),
    zone = String(o.zone) || "UTC",
    [add, A] = useState("Australia/Sydney"),
    [now, N] = useState(0),
    [wall, W] = useState(""),
    [base, B] = useState("UTC"),
    r = job.result ? JSON.parse(String(job.result.value)) : null,
    zz = String(o.zones).split(",").filter(Boolean)
  useEffect(() => {
    const z = Intl.DateTimeFormat().resolvedOptions().timeZone,
      d = new Date()
    update("zone", z)
    B(z)
    W(wallInput(d, z, true))
    change(stamp ? String(Math.floor(+d / 1000)) : wallInput(d, z))
    N(Math.floor(+d / 1000))
    const t = setInterval(() => N(Math.floor(Date.now() / 1000)), 1000)
    return () => clearInterval(t)
  }, [id, stamp, change])
  let reverse: Date | undefined
  try {
    if (wall) reverse = wallDate(wall, base)
  } catch {}
  return (
    <BenchFrame id={id} status={status}>
      <div className="grid content-start gap-4 p-4">
        {stamp ? (
          <div className="editor-toolbar">
            <Input
              className="max-w-xs font-mono"
              aria-label="Unix timestamp"
              value={source}
              onChange={(e) => change(e.target.value)}
            />
            <Segments
              label="Timestamp unit"
              choices={units}
              value={String(o.unit)}
              change={(v) => update("unit", v)}
            />
            <Button
              variant="outline"
              onClick={() => {
                update("unit", "s")
                change(String(now))
              }}
            >
              Now
            </Button>
            <small>Current Unix time {now || "…"}</small>
          </div>
        ) : (
          <div className="grid items-end gap-3 sm:grid-cols-3">
            <WallInput s={source} change={change} />
            <ZoneSelect
              label="In time zone"
              value={zone}
              change={(v) => update("zone", v)}
            />
            <CopyButton label="Copy UTC ISO" text={r?.iso || ""} />
          </div>
        )}
        {job.error && <p role="alert">{job.error}</p>}
        {stamp && r && (
          <div className="grid gap-2 sm:grid-cols-2">
            {Object.entries(r.cards).map(([k, v]) => (
              <Card className="p-3" key={k}>
                <small>{k}</small>
                <code>{String(v)}</code>
              </Card>
            ))}
          </div>
        )}
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {r?.views.map(
            (v: {
              zone: string
              time: string
              offset: string
              day: string
              full: string
              hours: string
            }) => (
              <Card key={v.zone} className="p-3">
                <div className="flex items-center justify-between">
                  <h2>{v.zone.replaceAll("_", " ")}</h2>
                  {v.zone !== zone && (
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={"Remove " + v.zone}
                      onClick={() =>
                        update(
                          "zones",
                          zz.filter((z) => z !== v.zone).join(","),
                        )
                      }
                    >
                      ×
                    </Button>
                  )}
                </div>
                <small>
                  {v.offset} · {v.day}
                </small>
                <strong>{stamp ? v.full : v.time}</strong>
                {!stamp && <small>{v.hours}</small>}
              </Card>
            ),
          )}
        </div>
        <div className="flex max-w-md items-end gap-2">
          <ZoneSelect label="Add a time zone" value={add} change={A} />
          <Button
            disabled={zz.includes(add) || zone === add}
            onClick={() => update("zones", [...zz, add].join(","))}
          >
            Add
          </Button>
        </div>
        {stamp && (
          <Card className="p-4">
            <h2>Date → timestamp</h2>
            <WallInput seconds s={wall} change={W} />
            <ZoneSelect label="In time zone" value={base} change={B} />
            {reverse ? (
              <p>
                {Math.floor(+reverse / 1000)} · {+reverse} ·{" "}
                {reverse.toISOString()}
              </p>
            ) : (
              <p>Choose a valid local time.</p>
            )}
          </Card>
        )}
      </div>
    </BenchFrame>
  )
}
