"use client"
import { useMemo, useState, useEffect, useRef, useId } from "react"
import { Download, ImagePlus, X } from "lucide-react"
import { BenchFrame } from "../bench-frame"
import { Inspector, ChoiceRow } from "../inspector"
import { useImageJob } from "../use-image-job"
import { downloadResult } from "../pdf/use-document"
import { Button } from "../ui/button"
import {
  Field,
  FieldSet,
  FieldGroup,
  FieldLegend,
  FieldLabel,
} from "../ui/field"
import { Input } from "../ui/input"
import { Textarea } from "../ui/textarea"
import { Checkbox } from "../ui/checkbox"
import { Slider } from "../ui/slider"
import { MenuSelect } from "../menu-select"
import { Alert, AlertDescription } from "../ui/alert"
import {
  artSizes,
  backgrounds,
  safeAreas,
} from "@/core/engines/social-art-specs"
import { describeTool, runTool, type Options } from "@/core"
export function SocialArtPage({ id }: { id: string }) {
  const spec = describeTool(id),
    [o, setO] = useState<Options>(() =>
      Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
    ),
    [open, setOpen] = useState(false),
    [guide, setGuide] = useState(true),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(""),
    picker = useRef<HTMLInputElement>(null),
    uid = useId(),
    job = useImageJob(id, o, true),
    [label, w, h] = artSizes[String(o.preset)],
    safe = safeAreas[String(o.preset)]
  useEffect(() => setOpen(!matchMedia("(max-width:760px)").matches), [])
  const set = (k: string, v: string | boolean | number) => {
    setError("")
    setO((prev) => ({ ...prev, [k]: v }))
  }
  async function save(format: string) {
    setSaving(true)
    setError("")
    try {
      const r =
        format === "PNG" && job.result
          ? job.result
          : await runTool(id, job.file ?? "", { ...o, format })
      downloadResult(r.value, r.mime, r.filename)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Image export failed.")
    } finally {
      setSaving(false)
    }
  }
  const sizeOptions = useMemo(
    () =>
      Object.entries(artSizes).map(([value, [name, w, h]]) => ({
        value,
        label: name + ": " + w + "×" + h,
      })),
    [],
  )
  function number(k: string, label: string, min: number, max: number) {
    return (
      <Field>
        <div className="art-value">
          <FieldLabel htmlFor={uid + k}>{label}</FieldLabel>
          <Input
            id={uid + k}
            type="number"
            min={min}
            max={max}
            value={Number(o[k])}
            onChange={(e) => {
              if (e.target.value !== "")
                set(k, Math.min(max, Math.max(min, e.target.valueAsNumber)))
            }}
          />
          %
        </div>
        <Slider
          thumbLabel={label + " slider"}
          min={min}
          max={max}
          step={1}
          value={[Number(o[k])]}
          onValueChange={(v) => set(k, Array.isArray(v) ? v[0] : v)}
        />
      </Field>
    )
  }
  function color(k: string, label: string) {
    return (
      <div className="art-color" key={k}>
        <Input
          type="color"
          aria-label={label}
          value={/^#[\da-f]{6}$/i.test(String(o[k])) ? String(o[k]) : "#000000"}
          onChange={(e) => set(k, e.target.value)}
        />
        <Input
          aria-label={label + " hex value"}
          value={String(o[k])}
          onChange={(e) => set(k, e.target.value)}
        />
      </div>
    )
  }
  const controls = (
    <FieldGroup className="doc-settings">
      <FieldSet>
        <FieldLegend>Format</FieldLegend>
        <MenuSelect
          label="Platform size"
          value={String(o.preset)}
          options={sizeOptions}
          change={(v) => set("preset", v)}
        />
        {safe && (
          <FieldLabel>
            <Checkbox
              checked={guide}
              onCheckedChange={(v) => setGuide(v === true)}
            />
            Show safe area
          </FieldLabel>
        )}
        <FieldLabel>
          <Checkbox
            checked={Boolean(o.round)}
            onCheckedChange={(v) => set("round", v === true)}
          />
          Round (circle crop, transparent PNG)
        </FieldLabel>
      </FieldSet>
      <FieldSet>
        <FieldLegend>Photo</FieldLegend>
        <Input
          className="sr-only"
          tabIndex={-1}
          ref={picker}
          type="file"
          accept={spec.accept}
          aria-label="Photo file"
          onChange={(e) => {
            job.load(Array.from(e.target.files ?? []))
            e.target.value = ""
          }}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => picker.current?.click()}
          >
            <ImagePlus />
            {job.file ? "Replace" : "Add photo"}
          </Button>
          {job.file && (
            <Button variant="ghost" size="sm" onClick={job.clear}>
              <X />
              Remove
            </Button>
          )}
        </div>
        {job.file && (
          <>
            <ChoiceRow
              label="Photo scaling"
              value={String(o.fit)}
              values={["Fill", "Fit"]}
              set={(v) => set("fit", v)}
            />
            {number("zoom", "Zoom", 50, 300)}
            {number("horizontal", "Horizontal", 0, 100)}
            {number("vertical", "Vertical", 0, 100)}
            {number("darken", "Darken", 0, 80)}
          </>
        )}
      </FieldSet>
      <FieldSet>
        <FieldLegend>Background</FieldLegend>
        <MenuSelect
          label="Background style"
          options={backgrounds}
          value={String(o.background)}
          change={(v) => set("background", v)}
        />
        <div className="art-palette">
          {[1, 2, 3, 4].map((i) => color("color" + i, "Color " + i))}
        </div>
      </FieldSet>
      <FieldSet>
        <FieldLegend>Text</FieldLegend>
        <Field>
          <FieldLabel htmlFor={uid + "head"}>Headline</FieldLabel>
          <Textarea
            id={uid + "head"}
            value={String(o.headline)}
            onChange={(e) => set("headline", e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={uid + "sub"}>Subtitle</FieldLabel>
          <Input
            id={uid + "sub"}
            value={String(o.subtitle)}
            onChange={(e) => set("subtitle", e.target.value)}
          />
        </Field>
        <ChoiceRow
          label="Alignment"
          values={["Left", "Center"]}
          value={String(o.align)}
          set={(v) => set("align", v)}
        />
        <ChoiceRow
          label="Text background"
          values={["Card", "Dark", "None"]}
          value={String(o.box)}
          set={(v) => set("box", v)}
        />
        {number("textSize", "Text size", 40, 180)}
        {color("ink", "Text color")}
      </FieldSet>
    </FieldGroup>
  )
  return (
    <BenchFrame
      id={id}
      visual
      status={
        error ||
        job.error ||
        (job.busy ? "Rendering…" : label + " · " + w + " × " + h)
      }
      commands={
        <>
          {["JPG", "PNG"].map((fmt) => (
            <Button
              key={fmt}
              size="sm"
              variant={fmt === "PNG" ? "default" : "outline"}
              disabled={
                saving ||
                job.busy ||
                !!job.error ||
                (fmt === "JPG" && !!o.round)
              }
              onClick={() => void save(fmt)}
            >
              <Download />
              {fmt}
            </Button>
          ))}
        </>
      }
      inspector={
        <Inspector
          name="Social image"
          spec={spec}
          options={o}
          change={set}
          open={open}
          setOpen={setOpen}
          visual
          wrapControls={() => controls}
        />
      }
    >
      <div
        className="art-stage"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          e.stopPropagation()
          job.load(Array.from(e.dataTransfer.files))
        }}
      >
        {job.output && (
          <figure
            style={{
              aspectRatio: w + "/" + h,
              width: "min(100%, calc((100dvh - 10rem) * " + w / h + "))",
            }}
          >
            <img alt="Social image preview" src={job.output} />
            {safe && guide && (
              <div
                aria-label="Safe area guide"
                className="art-guide"
                style={{
                  width: 100 * safe[0] + "%",
                  height: 100 * safe[1] + "%",
                }}
              />
            )}
          </figure>
        )}
        {(error || job.error) && (
          <Alert>
            <AlertDescription>{error || job.error}</AlertDescription>
          </Alert>
        )}
      </div>
    </BenchFrame>
  )
}
