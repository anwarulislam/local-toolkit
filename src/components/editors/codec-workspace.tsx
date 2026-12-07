"use client"
import { useState, useEffect } from "react"
import { describeTool } from "@/core/manifest"
import { codecFamily, codecFormats } from "@/core/engines/codecs-specs"
import { BenchFrame } from "../bench-frame"
import { Checkbox } from "../ui/checkbox"
import { Field, FieldLabel } from "../ui/field"
import { MenuSelect } from "../menu-select"
import { ToggleGroup, ToggleGroupItem } from "../ui/toggle-group"
import { CopyButton } from "../copy-button"
import { TextPanes } from "./text-panes"
import type { Options, Option } from "@/core/types"

export function Segments({
  label,
  choices,
  value,
  change,
  caption = false,
}: {
  label: string
  choices: string[]
  value: string
  change: (s: string) => void
  caption?: boolean
}) {
  return (
    <div className="editor-segments">
      {caption && <span>{label}</span>}
      <ToggleGroup
        aria-label={label}
        value={[value]}
        onValueChange={(v) => {
          if (v[0]) change(v[0])
        }}
        spacing={0}
        variant="outline"
      >
        {choices.map((v) => (
          <ToggleGroupItem key={v} value={v}>
            {v}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}
function Check({
  label,
  checked,
  change,
}: {
  label: string
  checked: boolean
  change: (v: boolean) => void
}) {
  return (
    <Field orientation="horizontal" className="w-auto">
      <FieldLabel>
        <Checkbox
          checked={checked}
          onCheckedChange={(v) => change(v === true)}
        />
        {label}
      </FieldLabel>
    </Field>
  )
}
export function CodecWorkspace({ id }: { id: string }) {
  const spec = describeTool(id),
    family = codecFamily(id)
  const [opts, setOpts] = useState<Options>(() =>
      Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
    ),
    [text, setText] = useState(spec.example ?? ""),
    [computed, setComputed] = useState({ text: "", error: "" })
  const decode = opts.direction === "Decode",
    fmt = String(opts.format),
    set = (k: string, v: Option) => setOpts((o) => ({ ...o, [k]: v }))
  useEffect(() => {
    let active = true,
      worker: Worker | undefined
    const t = setTimeout(() => {
      try {
        worker = new Worker(new URL("../../core/worker.ts", import.meta.url))
        worker.onmessage = ({ data }) => {
          if (active)
            setComputed(
              data.ok
                ? { text: String(data.result.value), error: "" }
                : { text: "", error: data.error },
            )
          worker?.terminate()
        }
        worker.onerror = () => {
          if (active)
            setComputed({ text: "", error: "Unable to process this input." })
          worker?.terminate()
        }
        worker.postMessage({ id, input: text, options: opts })
      } catch (e) {
        if (active) setComputed({ text: "", error: String(e) })
      }
    }, 50)
    return () => {
      active = false
      clearTimeout(t)
      worker?.terminate()
    }
  }, [text, opts, id])
  const from =
      family === "bytes"
        ? decode
          ? fmt
          : "Text"
        : family === "regex"
          ? "Text"
          : "Input",
    to =
      family === "bytes"
        ? decode
          ? "Text"
          : fmt
        : family === "url"
          ? decode
            ? "Decoded"
            : "Encoded"
          : family === "html"
            ? decode
              ? "Decoded text"
              : "Escaped HTML"
            : "Escaped pattern"
  let url: URL | undefined
  if (family === "url" && decode) {
    try {
      url = new URL(text)
    } catch {
      /* Only absolute URLs have a parts table. */
    }
  }
  const dirNames =
    family === "bytes"
      ? ["Text → " + fmt, fmt + " → Text"]
      : ["Encode", "Decode"]
  return (
    <BenchFrame
      id={id}
      status={
        computed.error ||
        (!text
          ? "Ready"
          : family === "bytes"
            ? (decode ? "Decoded from " : "Encoded to ") + fmt
            : family === "url"
              ? (decode ? "Decoded " : "Encoded ") + text.length + " characters"
              : family === "html"
                ? decode
                  ? "Entities decoded as plain text"
                  : "Escaped HTML"
                : "Escaped regular expression")
      }
    >
      <div className="editor-workspace">
        <div className="editor-toolbar">
          {family === "bytes" && (
            <div className="editor-segments">
              <span>Format</span>
              <MenuSelect
                label="Format"
                value={fmt}
                options={codecFormats}
                change={(v) => set("format", v)}
              />
            </div>
          )}
          {family !== "regex" && (
            <Segments
              label="Direction"
              choices={dirNames}
              value={dirNames[decode ? 1 : 0]}
              change={(v) =>
                set("direction", v === dirNames[0] ? "Encode" : "Decode")
              }
            />
          )}
          {family === "bytes" && !decode && codecFormats.indexOf(fmt) < 5 && (
            <Segments
              label="Separator"
              caption
              choices={["Space", "None", "Comma", "Line"]}
              value={String(opts.separator)}
              change={(v) => set("separator", v)}
            />
          )}
          {family === "bytes" && !decode && fmt === "Hex" && (
            <Check
              label="Uppercase"
              checked={!!opts.uppercase}
              change={(v) => set("uppercase", v)}
            />
          )}
          {family === "url" &&
            (decode ? (
              <Check
                label="Treat + as space"
                checked={!!opts.plus}
                change={(v) => set("plus", v)}
              />
            ) : (
              <Segments
                caption
                label="Encode as"
                choices={["Component", "Full URL", "Form (+)"]}
                value={String(opts.urlMode)}
                change={(v) => set("urlMode", v)}
              />
            ))}
          {family === "html" && !decode && (
            <>
              <Check
                label="Escape quotes"
                checked={!!opts.quotes}
                change={(v) => set("quotes", v)}
              />
              <Check
                label="Encode non-ASCII as &#38;#x…;"
                checked={!!opts.ascii}
                change={(v) => set("ascii", v)}
              />
            </>
          )}
          {family === "regex" && (
            <Segments
              label="Output"
              choices={["Pattern", "new RegExp(…)"]}
              value={String(opts.style)}
              change={(v) => set("style", v)}
            />
          )}
        </div>
        {computed.error && <div role="alert">{computed.error}</div>}
        <TextPanes
          id={id}
          sourceLabel={from}
          resultLabel={to}
          source={text}
          result={computed.text}
          change={setText}
        />
        {url && (
          <div className="url-report">
            <h2>URL parts</h2>
            <dl>
              {[
                ["Protocol", url.protocol],
                ["Host", url.host],
                ["Path", url.pathname],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <h2>Query parameters</h2>
            <dl>
              {Array.from(url.searchParams, ([k, v], i) => (
                <div key={i}>
                  <dt>{k}</dt>
                  <dd>
                    {v} <CopyButton label={"Copy " + k} text={v} />
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>
    </BenchFrame>
  )
}
