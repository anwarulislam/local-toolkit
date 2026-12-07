"use client"
import { useEditorModel } from "../editors/use-editor-model"
import { useTextSource } from "../editors/use-text-source"
import { BenchFrame } from "../bench-frame"
import { ToolInput, TextResult } from "../editors/tool-form"
import { Segments } from "../editors/codec-workspace"
import { Card } from "../ui/card"
import { Amount } from "../codes/controls"
import { netModes, netSamples } from "@/core/engines/network-specs"
import { ChmodPage } from "./permissions-page"
export function NetworkPage({ id }: { id: string }) {
  return id === "chmod-calculator" ? (
    <ChmodPage id={id} />
  ) : (
    <AddressPage id={id} />
  )
}
function AddressPage({ id }: { id: string }) {
  const { source, change, o, update, job, status } = useEditorModel(id),
    mode = String(o.mode),
    r = job.result,
    ls = Number(r?.metrics?.list || 0),
    data: Record<string, string> = r && !ls ? JSON.parse(String(r.value)) : {}
  useTextSource(id, change)
  return (
    <BenchFrame id={id} status={status}>
      <div className="grid content-start gap-4 p-4">
        <div className="overflow-x-auto">
          <Segments
            label="Address operation"
            choices={netModes}
            value={mode}
            change={(v) => {
              update("mode", v)
              change(netSamples[netModes.indexOf(v)])
            }}
          />
        </div>
        <ToolInput
          label={
            mode === "IPv6"
              ? "IPv6 address (optionally /prefix)"
              : mode === "Convert IP"
                ? "IPv4 address, decimal integer or hex"
                : mode === "Range → CIDR"
                  ? "First address"
                  : "IPv4 address with prefix or mask"
          }
          value={source}
          change={change}
        />
        {mode === "Split" && (
          <Amount
            label="New prefix"
            min={0}
            max={32}
            value={Number(o.prefix)}
            change={(v) => update("prefix", v)}
          />
        )}{" "}
        {mode === "Range → CIDR" && (
          <ToolInput
            label="Last address"
            value={String(o.end)}
            change={(v) => update("end", v)}
          />
        )}{" "}
        {job.error && <p role="alert">{job.error}</p>}
        {ls > 0 ? (
          <TextResult
            title={mode === "Split" ? "Subnets" : ls + " CIDR blocks"}
            text={String(r?.value)}
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {Object.entries(data).map(([k, v]) => (
              <Card key={k} className="p-3">
                <small>{k}</small>
                <code className="break-all">{v}</code>
              </Card>
            ))}
          </div>
        )}
        <small>All calculations run locally. No addresses are contacted.</small>
      </div>
    </BenchFrame>
  )
}
