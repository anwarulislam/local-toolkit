"use client"
import { useEffect, useState } from "react"
import { describeTool, type Options } from "@/core"
import { qrFields, qrKinds } from "@/core/engines/qr-specs"
import { Inspector, ChoiceRow } from "../inspector"
import { BenchFrame } from "../bench-frame"
import { MenuSelect } from "../menu-select"
import {
  Field,
  FieldLabel,
  FieldGroup,
  FieldSet,
  FieldLegend,
} from "../ui/field"
import { Textarea } from "../ui/textarea"
import { Input } from "../ui/input"
import { Checkbox } from "../ui/checkbox"
import { Button } from "../ui/button"
import { CopyButton } from "../copy-button"
import { Alert, AlertDescription } from "../ui/alert"
import { Amount, ColorPair } from "./controls"
import { useSymbol } from "./use-symbol"
export function QrPage({ id }: { id: string }) {
  const spec = describeTool(id),
    [o, set] = useState<Options>(() =>
      Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
    ),
    [open, show] = useState(false),
    job = useSymbol(id, "", o),
    kind = String(o.kind),
    change = (k: string, v: string | boolean | number) =>
      set((prev) => ({ ...prev, [k]: v })),
    m = job.m
  useEffect(() => show(!matchMedia("(max-width:760px)").matches), [])
  return (
    <BenchFrame
      id={id}
      status={
        job.error ||
        (m
          ? "Version " +
            m.version +
            " · " +
            m.modules +
            "×" +
            m.modules +
            " modules · " +
            m.bytes +
            " bytes"
          : "Preparing code…")
      }
      commands={
        <>
          <CopyButton label="Copy content" text={String(m?.content ?? "")} />
          {["SVG", "PNG"].map((format) => (
            <Button
              key={format}
              size="sm"
              variant={format === "SVG" ? "outline" : "default"}
              disabled={!m || job.busy}
              onClick={() => void job.save(format)}
            >
              {format}
            </Button>
          ))}
        </>
      }
      inspector={
        <Inspector
          spec={spec}
          name="QR code"
          open={open}
          setOpen={show}
          options={o}
          change={change}
          visual
          wrapControls={() => (
            <FieldGroup className="doc-settings">
              <FieldSet>
                <FieldLegend>Content</FieldLegend>
                <Field>
                  <FieldLabel htmlFor="qr-kind">Type</FieldLabel>
                  <MenuSelect
                    label="Type"
                    id="qr-kind"
                    value={kind}
                    options={qrKinds}
                    change={(v) => change("kind", v)}
                  />
                </Field>
                {qrFields[kind].map(([key, label]) => (
                  <Field key={key}>
                    <FieldLabel htmlFor={"qr-" + key}>{label}</FieldLabel>
                    {key === "body" || key === "message" ? (
                      <Textarea
                        id={"qr-" + key}
                        value={String(o[key])}
                        onChange={(e) => change(key, e.target.value)}
                      />
                    ) : (
                      <Input
                        id={"qr-" + key}
                        value={String(o[key])}
                        onChange={(e) => change(key, e.target.value)}
                      />
                    )}
                  </Field>
                ))}
                {kind === "Wi-Fi" && (
                  <>
                    <ChoiceRow
                      label="Security"
                      values={["WPA", "WEP", "Open"]}
                      value={String(o.security)}
                      set={(v) => change("security", v)}
                    />
                    <FieldLabel>
                      <Checkbox
                        checked={!!o.hidden}
                        onCheckedChange={(v) => change("hidden", v === true)}
                      />
                      Hidden network
                    </FieldLabel>
                  </>
                )}
              </FieldSet>
              <FieldSet>
                <FieldLegend>Style</FieldLegend>
                <ChoiceRow
                  label="Error correction"
                  values={["L", "M", "Q", "H"]}
                  value={String(o.ecc)}
                  set={(v) => change("ecc", v)}
                />
                <small>
                  Higher error correction tolerates more damage and increases
                  code density.
                </small>
                {["fg", "bg"].map((k, i) => (
                  <ColorPair
                    key={k}
                    label={i ? "Background" : "Foreground"}
                    value={String(o[k])}
                    change={(v) => change(k, v)}
                  />
                ))}
                <Amount
                  label="Quiet zone"
                  value={Number(o.margin)}
                  min={0}
                  max={10}
                  unit="modules"
                  change={(v) => change("margin", v)}
                />
                <Amount
                  label="PNG size"
                  value={Number(o.scale)}
                  min={4}
                  max={40}
                  unit="px/module"
                  display={
                    m ? m.width + " × " + m.width + " pixels" : undefined
                  }
                  change={(v) => change("scale", v)}
                />
                <FieldLabel>
                  <Checkbox
                    checked={!!o.round}
                    onCheckedChange={(v) => change("round", v === true)}
                  />
                  Round dots
                </FieldLabel>
              </FieldSet>
            </FieldGroup>
          )}
        />
      }
    >
      <div className="code-center">
        {job.src && (
          <img className="qr-symbol" src={job.src} alt="QR code preview" />
        )}
        {m && <code>{String(m.content).split("\n")[0]}</code>}
        {job.error && (
          <Alert>
            <AlertDescription>{job.error}</AlertDescription>
          </Alert>
        )}
      </div>
    </BenchFrame>
  )
}
