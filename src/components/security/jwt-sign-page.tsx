"use client"
import { useEffect } from "react"
import { useEditorModel } from "../editors/use-editor-model"
import { BenchFrame } from "../bench-frame"
import { Card } from "../ui/card"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { MenuSelect } from "../menu-select"
import { ToolInput, TextResult } from "../editors/tool-form"
import { tokenAlgs } from "@/core/engines/token-specs"
import { Field, FieldLabel } from "../ui/field"
export function JwtSignPage({ id }: { id: string }) {
  const { source, change, o, update, job, status, set } = useEditorModel(id),
    hs = String(o.algorithm).startsWith("HS")
  useEffect(() => {
    const now = Math.floor(Date.now() / 1000)
    change(
      JSON.stringify(
        { sub: "1234567890", name: "Ada Lovelace", iat: now, exp: now + 3600 },
        null,
        2,
      ),
    )
  }, [change])
  const claim = (k: string, delta: number) => {
    try {
      const v = JSON.parse(source)
      if (v && typeof v === "object" && !Array.isArray(v))
        change(
          JSON.stringify(
            { ...v, [k]: Math.floor(Date.now() / 1000) + delta },
            null,
            2,
          ),
        )
    } catch {
      /* The editor displays the parse error. */
    }
  }
  return (
    <BenchFrame id={id} status={status}>
      <div className="worksheet-layout">
        <Card className="audio-card">
          <Field>
            <FieldLabel htmlFor="jwt-alg">Algorithm</FieldLabel>
            <MenuSelect
              id="jwt-alg"
              label="Algorithm"
              options={tokenAlgs}
              value={String(o.algorithm)}
              change={(v) =>
                set((p) => ({
                  ...p,
                  algorithm: v,
                  key: hs === v.startsWith("HS") ? p.key : "",
                }))
              }
            />
          </Field>
          <ToolInput
            multi
            label="Header"
            value={String(o.header)}
            change={(v) => update("header", v)}
          />
          <ToolInput multi label="Payload" value={source} change={change} />
          <div className="flex flex-wrap gap-1">
            {[
              ["iat = now", "iat", 0],
              ["exp +1h", "exp", 3600],
              ["exp +1d", "exp", 86400],
              ["exp +30d", "exp", 2592000],
              ["nbf = now", "nbf", 0],
            ].map(([label, key, t]) => (
              <Button
                size="sm"
                key={label}
                variant="outline"
                onClick={() => claim(String(key), Number(t))}
              >
                {label}
              </Button>
            ))}
          </div>
          {hs ? (
            <Field>
              <FieldLabel htmlFor="jwt-key">Secret</FieldLabel>
              <Input
                type="password"
                id="jwt-key"
                autoComplete="off"
                value={String(o.key)}
                onChange={(e) => update("key", e.target.value)}
              />
            </Field>
          ) : (
            <ToolInput
              multi
              label="Private key (PKCS#8 PEM)"
              value={String(o.key)}
              change={(v) => update("key", v)}
            />
          )}
        </Card>
        <div className="grid content-start gap-3">
          <TextResult title="Token" text={String(job.result?.value || "")} />
          {job.error && <p role="alert">{job.error}</p>}
          <small>Use test keys when debugging. Keys stay in this tab.</small>
        </div>
      </div>
    </BenchFrame>
  )
}
