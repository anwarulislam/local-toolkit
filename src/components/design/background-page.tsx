"use client"
import { useMemo, useState } from "react"
import { Trash2, Shuffle } from "lucide-react"
import { BenchFrame } from "../bench-frame"
import { Inspector } from "../inspector"
import { Amount, ColorPair } from "../codes/controls"
import { MenuSelect } from "../menu-select"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { Field, FieldLabel, FieldSet, FieldLegend } from "../ui/field"
import { Card } from "../ui/card"
import { CopyButton } from "../copy-button"
import { useImageJob } from "../use-image-job"
import { downloadResult } from "../pdf/use-document"
import { byId } from "@/catalog"
import { describeTool, runTool, type Options } from "@/core"
import {
  bgModes,
  bgPalettes,
  dimensions,
} from "@/core/engines/background-specs"
export function BackgroundPage({ id }: { id: string }) {
  const spec = describeTool(id),
    [o, O] = useState<Options>(() =>
      Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
    ),
    [open, P] = useState(true),
    [err, E] = useState(""),
    [saving, S] = useState(false),
    patch = (v: Options) => O((p) => ({ ...p, ...v })),
    set = (k: string, v: string | number) => patch({ [k]: v }),
    mode = bgModes.indexOf(String(o.mode)),
    colors = String(o.colors).split(","),
    palette = (a: string[]) => set("colors", a.join(",")),
    preset =
      Object.keys(dimensions).find(
        (k) => dimensions[k][0] === o.width && dimensions[k][1] === o.height,
      ) || "Custom",
    preview = useMemo(() => ({ ...o, format: "PNG" }), [o]),
    job = useImageJob(id, preview, true),
    css = String(job.result?.metrics?.CSS || "")
  const amount = (key: string, unit: string) => {
    const f = spec.fields.find((f) => f.key === key)!
    return (
      f.type === "number" && (
        <Amount
          label={f.label}
          value={Number(o[key])}
          min={f.min}
          max={f.max}
          step={f.step}
          unit={unit}
          change={(v) => set(key, v)}
        />
      )
    )
  }
  async function save(fmt: string) {
    S(true)
    E("")
    try {
      const r =
        fmt === "PNG" && job.result
          ? job.result
          : await runTool(id, "", { ...o, format: fmt })
      downloadResult(r.value, r.mime, r.filename)
    } catch (e) {
      E(e instanceof Error ? e.message : "Could not export image.")
    } finally {
      S(false)
    }
  }
  return (
    <BenchFrame
      id={id}
      visual
      status={err || job.error || o.width + " × " + o.height + " · " + o.mode}
      commands={
        <>
          {css && <CopyButton label="Copy CSS" text={css} />}
          <Button
            size="sm"
            variant="outline"
            disabled={saving || job.busy || !!job.error}
            onClick={() => void save("JPG")}
          >
            JPG
          </Button>
          <Button
            size="sm"
            disabled={saving || job.busy || !!job.error}
            onClick={() => void save("PNG")}
          >
            PNG
          </Button>
        </>
      }
      inspector={
        <Inspector
          visual
          name={byId.get(id)!.name}
          spec={spec}
          options={o}
          change={(k, v) => patch({ [k]: v })}
          open={open}
          setOpen={P}
          wrapControls={() => (
            <>
              <FieldSet className="side-section">
                <FieldLegend>Style</FieldLegend>
                <Field>
                  <FieldLabel htmlFor="bg-type">Type</FieldLabel>
                  <MenuSelect
                    label="Type"
                    id="bg-type"
                    options={bgModes}
                    value={String(o.mode)}
                    change={(v) => set("mode", v)}
                  />
                </Field>
                {mode >= 5 && amount("scale", "px")}
                {mode >= 4 && amount("weight", "%")}
                {[1, 7].includes(mode) && amount("angle", "°")}
                {[3, 4].includes(mode) && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      set(
                        "seed",
                        crypto.getRandomValues(new Uint32Array(1))[0] >>> 1,
                      )
                    }
                  >
                    <Shuffle />
                    Shuffle
                  </Button>
                )}
              </FieldSet>
              <FieldSet className="side-section">
                <FieldLegend>Colors</FieldLegend>
                <div className="bg-palette-list">
                  {bgPalettes.map((p, i) => (
                    <Button
                      key={i}
                      variant="outline"
                      aria-label={"Palette " + (i + 1)}
                      onClick={() => palette(p)}
                    >
                      {p.map((k) => (
                        <i key={k} style={{ background: k }} />
                      ))}
                    </Button>
                  ))}
                </div>
                {colors.map((color, i) => (
                  <div className="bg-color-row" key={i}>
                    <ColorPair
                      label={i ? "Color " + (i + 1) : "Background"}
                      value={color}
                      change={(v) =>
                        palette(colors.map((c, j) => (j === i ? v : c)))
                      }
                    />
                    <Button
                      aria-label={"Remove color " + (i + 1)}
                      size="icon-xs"
                      variant="ghost"
                      disabled={colors.length < 2}
                      onClick={() => palette(colors.filter((_, j) => j !== i))}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                ))}
                <Button
                  variant="outline"
                  disabled={colors.length >= 12}
                  onClick={() => palette([...colors, "#ffffff"])}
                >
                  Add color
                </Button>
              </FieldSet>
              <FieldSet className="side-section">
                <FieldLegend>Size</FieldLegend>
                <MenuSelect
                  label="Size preset"
                  value={preset}
                  options={[...Object.keys(dimensions), "Custom"]}
                  change={(s) => {
                    if (dimensions[s])
                      patch({
                        width: dimensions[s][0],
                        height: dimensions[s][1],
                      })
                  }}
                />
                <div className="audio-times">
                  {["width", "height"].map((k) => (
                    <Field key={k}>
                      <FieldLabel htmlFor={k}>
                        {k === "width" ? "Width" : "Height"}
                      </FieldLabel>
                      <Input
                        id={k}
                        type="number"
                        min={16}
                        max={8000}
                        value={String(o[k])}
                        onChange={(e) =>
                          set(k, e.target.value === "" ? "" : +e.target.value)
                        }
                      />
                    </Field>
                  ))}
                </div>
              </FieldSet>
            </>
          )}
        />
      }
    >
      <div className="background-layout">
        <div className="gif-stage">
          {job.output && <img src={job.output} alt="Background preview" />}
        </div>
        {css && (
          <Card className="design-code">
            <pre aria-label="Pattern CSS">{css}</pre>
          </Card>
        )}
        {(err || job.error) && <p role="alert">{err || job.error}</p>}
      </div>
    </BenchFrame>
  )
}
