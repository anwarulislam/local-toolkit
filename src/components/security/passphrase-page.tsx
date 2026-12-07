"use client"
import { useEffect, useState } from "react"
import { runTool, describeTool, type Options, type Result } from "@/core"
import { modes } from "@/core/engines/privacy-specs"
import { BenchFrame } from "../bench-frame"
import { Card } from "../ui/card"
import { Button } from "../ui/button"
import { CopyButton } from "../copy-button"
import { Segments } from "../editors/codec-workspace"
import { ToolControl } from "../editors/tool-form"
export function PassphrasePage({ id }: { id: string }) {
  const spec = describeTool(id),
    [o, O] = useState<Options>(() =>
      Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
    ),
    [tick, T] = useState(0),
    [r, R] = useState<Result | null>(null),
    [err, E] = useState(""),
    [more, More] = useState(false),
    values = String(r?.value || "").split("\n"),
    m = o.mode,
    visible =
      m === "Passphrase"
        ? ["words", "separator", "cap", "digit"]
        : m === "Password"
          ? ["length", "lower", "upper", "digits", "symbols", "avoid"]
          : m === "Secret key"
            ? ["bits"]
            : [
                "length",
                "alphabet",
                ...(o.alphabet === "Custom" ? ["custom"] : []),
              ]
  useEffect(() => {
    let live = true
    E("")
    void runTool(id, "", o)
      .then((v) => {
        if (!live) return
        R((old) =>
          more && old ? { ...v, value: old.value + "\n" + v.value } : v,
        )
      })
      .catch((e) => {
        if (live) {
          R(null)
          E(e.message)
        }
      })
    return () => {
      live = false
    }
  }, [id, o, tick, more])
  const set = (k: string, v: string | number | boolean) => {
    More(false)
    O((p) => ({
      ...p,
      [k]: v,
      ...(k === "mode" ? { length: v === "Password" ? 20 : 32 } : {}),
    }))
  }
  return (
    <BenchFrame id={id} status={err || String(r?.metrics?.status || "Ready")}>
      <div className="grid content-start gap-4 p-4">
        <Segments
          label="Generator"
          choices={modes}
          value={String(m)}
          change={(v) => set("mode", v)}
        />
        <Card className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <strong className="min-w-0 flex-1 break-all font-mono text-xl">
              {values[0]}
            </strong>
            <CopyButton label="Copy generated value" text={values[0]} />
            <Button
              onClick={() => {
                More(false)
                T((t) => t + 1)
              }}
            >
              New
            </Button>
          </div>
          <span>
            {err || String(r?.metrics?.bits || 0) + " bits of entropy"}
          </span>
        </Card>
        <div className="worksheet-layout">
          <Card className="audio-card">
            {spec.fields
              .filter((f) => visible.includes(f.key) || f.key === "count")
              .map((f) => (
                <ToolControl
                  key={f.key}
                  f={
                    f.type === "number" &&
                    f.key === "length" &&
                    m === "Password"
                      ? { ...f, min: 6, max: 128 }
                      : f
                  }
                  v={o[f.key]}
                  change={(v) => set(f.key, v)}
                />
              ))}
            {m === "Passphrase" && (
              <small>
                2,048 words · 11 bits per independently chosen word.
              </small>
            )}
          </Card>
          <Card className="audio-card">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  More(true)
                  T((t) => t + 1)
                }}
              >
                More
              </Button>
              <CopyButton label="Copy all" text={values.join("\n")} />
            </div>
            {values.slice(1).map((v, i) => (
              <code key={i} className="break-all">
                {v}
              </code>
            ))}
            {r?.metrics?.encodings &&
              Object.entries(JSON.parse(String(r.metrics.encodings))).map(
                ([k, v]) => (
                  <div key={k}>
                    <b>{k}</b>
                    <p className="break-all font-mono">{String(v)}</p>
                  </div>
                ),
              )}
          </Card>
        </div>
      </div>
    </BenchFrame>
  )
}
