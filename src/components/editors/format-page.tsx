"use client"
import { useState } from "react"
import { Download } from "lucide-react"
import { BenchFrame } from "../bench-frame"
import { TextPanes } from "./text-panes"
import { useTextJob } from "./use-text-job"
import { Button } from "../ui/button"
import { Checkbox } from "../ui/checkbox"
import { Field, FieldLabel } from "../ui/field"
import { Alert, AlertDescription } from "../ui/alert"
import { Segments } from "./codec-workspace"
import { Inspector } from "../inspector"
import { MenuSelect } from "../menu-select"
import { Amount } from "../codes/controls"
import { downloadResult } from "../pdf/use-document"
import { CopyButton } from "../copy-button"
import { describeTool, type Options } from "@/core"
import {
  formatSamples,
  sampleSql,
  yamlModes,
  xmlModes,
  dialects,
} from "@/core/engines/source-format-specs"
function useFormat(id: string) {
  const spec = describeTool(id),
    [o, O] = useState<Options>(() =>
      Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
    ),
    [s, S] = useState(spec.example || ""),
    job = useTextJob(id, s, o),
    r = job.result
  return {
    spec,
    o,
    change: (k: string, v: string | number | boolean) =>
      O((p) => ({ ...p, [k]: v })),
    s,
    S,
    r,
    text: String(r?.value || ""),
    error: job.error,
    save: () => {
      if (r) downloadResult(r.value, r.mime, r.filename)
    },
  }
}
function Check({
  name,
  v,
  change,
}: {
  name: string
  v: boolean
  change: (v: boolean) => void
}) {
  return (
    <Field orientation="horizontal" className="w-auto">
      <Checkbox id={name} checked={v} onCheckedChange={(b) => change(!!b)} />
      <FieldLabel htmlFor={name}>{name}</FieldLabel>
    </Field>
  )
}
export function SqlPage({ id }: { id: string }) {
  const f = useFormat(id),
    { o, change } = f,
    [open, P] = useState(true)
  return (
    <BenchFrame
      id={id}
      status={f.error || String(f.r?.metrics?.status || "Paste SQL to format")}
      commands={
        <>
          <CopyButton label="Copy SQL" text={f.text} />
          <Button
            disabled={!f.text}
            size="sm"
            variant="outline"
            data-tool-save
            aria-keyshortcuts="Control+s Meta+s"
            onClick={f.save}
          >
            Export
          </Button>
        </>
      }
      inspector={
        <Inspector
          visual
          name="SQL"
          spec={f.spec}
          open={open}
          setOpen={P}
          options={o}
          change={change}
          wrapControls={() => (
            <section className="side-section">
              <h3>Formatting</h3>
              <Segments
                caption
                label="Mode"
                choices={["Format", "Minify"]}
                value={String(o.mode)}
                change={(s) => change("mode", s)}
              />
              <Field>
                <FieldLabel htmlFor="dialect">Dialect</FieldLabel>
                <MenuSelect
                  label="Dialect"
                  id="dialect"
                  options={Object.keys(dialects)}
                  value={String(o.dialect)}
                  change={(s) => change("dialect", s)}
                />
              </Field>
              <Segments
                caption
                label="Keyword case"
                choices={["UPPER", "lower", "Preserve"]}
                value={String(o.keyword)}
                change={(s) => change("keyword", s)}
              />
              <Amount
                label="Indent width"
                min={1}
                max={8}
                value={Number(o.width)}
                change={(v) => change("width", v)}
              />
              <Check
                name="Indent with tabs"
                v={!!o.tabs}
                change={(v) => change("tabs", v)}
              />
              <Check
                name="Dense operators (a=b)"
                v={!!o.dense}
                change={(v) => change("dense", v)}
              />
            </section>
          )}
        />
      }
    >
      <div className="editor-workspace">
        {f.error && (
          <Alert>
            <AlertDescription>{f.error}</AlertDescription>
          </Alert>
        )}
        <TextPanes
          id={id}
          sourceLabel="SQL input"
          resultLabel="Formatted SQL"
          source={f.s}
          change={f.S}
          result={f.text}
          sourceActions={
            <Button size="xs" variant="ghost" onClick={() => f.S(sampleSql)}>
              Sample
            </Button>
          }
        />
      </div>
    </BenchFrame>
  )
}
export function FormatPage({ id }: { id: string }) {
  const f = useFormat(id),
    { o, change } = f,
    yaml = id.startsWith("yaml"),
    xml = id.startsWith("xml"),
    markup = !yaml && !xml,
    m = String(o.mode),
    lang = yaml
      ? m === "JSON → YAML"
        ? "JSON"
        : "YAML"
      : xml
        ? "XML"
        : String(o.language),
    out = yaml
      ? m === "YAML → JSON"
        ? "JSON"
        : "YAML"
      : m === "Validate"
        ? "Result"
        : m === "Minify"
          ? "Minified"
          : "Formatted"
  function changeLang(v: string) {
    if (f.s === formatSamples[lang]) f.S(formatSamples[v])
    change("language", v)
  }
  function changeMode(v: string) {
    if (yaml && f.s === formatSamples[lang])
      f.S(formatSamples[v === "JSON → YAML" ? "JSON" : "YAML"])
    change("mode", v)
  }
  return (
    <BenchFrame
      id={id}
      status={f.error || String(f.r?.metrics?.status || "Ready")}
    >
      <div className="editor-workspace">
        <div className="editor-toolbar">
          {markup && (
            <Segments
              label="Language"
              choices={["HTML", "CSS"]}
              value={lang}
              change={changeLang}
            />
          )}
          <Segments
            label="Operation"
            choices={yaml ? yamlModes : xml ? xmlModes : ["Beautify", "Minify"]}
            value={m}
            change={changeMode}
          />
          {(((yaml || markup) && m !== "Minify") ||
            (xml && m === "Format")) && (
            <Segments
              label="Indent"
              caption={yaml || xml}
              choices={yaml ? ["2", "4"] : ["2", "4", "Tab"]}
              value={String(o.indent)}
              change={(v) => change("indent", v)}
            />
          )}
          {yaml && m === "Format YAML" && (
            <Check
              name="Sort keys"
              v={!!o.sort}
              change={(v) => change("sort", v)}
            />
          )}
        </div>
        {xml && (
          <small>
            Checks XML well-formedness. DTD and XSD validation are outside this
            tool.
          </small>
        )}
        {f.error && (
          <Alert>
            <AlertDescription>{f.error}</AlertDescription>
          </Alert>
        )}
        <TextPanes
          id={id}
          sourceLabel={lang}
          resultLabel={out}
          source={f.s}
          change={f.S}
          result={f.text}
          resultActions={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Download"
              disabled={!f.r}
              data-tool-save
              aria-keyshortcuts="Control+s Meta+s"
              onClick={f.save}
            >
              <Download />
            </Button>
          }
        />
        {!f.error && (yaml || xml) && (
          <small>{yaml ? "✓ Valid" : "✓ Well-formed"}</small>
        )}
      </div>
    </BenchFrame>
  )
}
