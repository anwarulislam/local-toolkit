"use client"
import { Slider } from "./ui/slider"
import { useEffect, useEffectEvent, useId, useState } from "react"
import { PanelRightClose, Settings2 } from "lucide-react"
import { ToggleGroup, ToggleGroupItem } from "./ui/toggle-group"
import { palettes, isStudio } from "@/core/engines/studio-specs"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetClose,
  SheetFooter,
  SheetTrigger,
  SheetTitle,
  SheetDescription,
} from "./ui/sheet"
import {
  FieldGroup,
  Field,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "./ui/field"
import { MenuSelect } from "./menu-select"
import { Checkbox } from "./ui/checkbox"
import { Button } from "./ui/button"
import { Input } from "./ui/input"
import type { Spec, Field as Definition, Option, Options } from "@/core/types"
function Control({
  f,
  value,
  change,
  disabledChoices,
  slider = false,
  visual = false,
}: {
  disabledChoices?: string[]
  visual?: boolean
  slider?: boolean
  f: Definition
  value: Option
  change: (key: string, v: Option) => void
}) {
  const id = useId()
  if (visual && f.type === "select")
    return (
      <ChoiceRow
        label={f.label}
        values={f.choices}
        value={String(value)}
        set={(v) => change(f.key, v)}
        disabledChoices={disabledChoices}
        swatches={f.key === "palette"}
      />
    )
  return (
    <Field orientation={f.type === "boolean" ? "horizontal" : "vertical"}>
      <FieldLabel htmlFor={id}>{f.label}</FieldLabel>
      {f.type === "select" ? (
        <MenuSelect
          id={id}
          label={f.label}
          value={String(value)}
          change={(v) => change(f.key, v)}
          options={f.choices}
        />
      ) : f.type === "boolean" ? (
        <Checkbox
          id={id}
          checked={Boolean(value)}
          onCheckedChange={(v) => change(f.key, v === true)}
        />
      ) : (
        <>
          {slider && f.type === "number" && (
            <Slider
              thumbLabel={f.label + " slider"}
              value={[typeof value === "number" ? value : f.initial]}
              min={f.min}
              max={f.max}
              step={f.step}
              onValueChange={(v) => change(f.key, Array.isArray(v) ? v[0] : v)}
            />
          )}
          <Input
            id={id}
            type={
              f.type === "number"
                ? "number"
                : f.key.endsWith("Color")
                  ? "color"
                  : "text"
            }
            {...(f.type === "number"
              ? { min: f.min, max: f.max, step: f.step }
              : {})}
            value={String(value)}
            onChange={(e) =>
              change(
                f.key,
                f.type === "number" && e.target.value !== ""
                  ? e.target.valueAsNumber
                  : e.target.value,
              )
            }
          />
        </>
      )}
    </Field>
  )
}
export function ChoiceRow({
  label,
  values,
  value,
  set,
  disabledChoices,
  swatches = false,
}: {
  label: string
  values: readonly string[]
  value: string
  set: (v: string) => void
  disabledChoices?: string[]
  swatches?: boolean
}) {
  return (
    <div className="choice-field">
      <span>{label}</span>
      <ToggleGroup
        aria-label={label}
        value={[value]}
        onValueChange={(v) => {
          if (v[0]) set(v[0])
        }}
        spacing={0}
        variant="outline"
      >
        {values.map((v) => (
          <ToggleGroupItem
            key={v}
            value={v}
            disabled={disabledChoices?.includes(v)}
            title={
              disabledChoices?.includes(v)
                ? v + " encoding is unavailable in this browser"
                : v
            }
            aria-label={v}
            style={
              swatches && palettes[v]
                ? {
                    background:
                      "linear-gradient(135deg," + palettes[v].join(",") + ")",
                  }
                : undefined
            }
          >
            {swatches && palettes[v] ? <span className="sr-only">{v}</span> : v}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}
export function Inspector({
  name,
  spec,
  options,
  change,
  open,
  setOpen,
  wrapControls,
  sectionStart,
  visual = false,
  label = "Tool options",
  summary,
  extra,
}: {
  name: string
  spec: Spec
  options: Options
  change: (k: string, v: Option) => void
  open: boolean
  setOpen: (v: boolean) => void
  sectionStart?: (title: string) => React.ReactNode
  wrapControls?: (v: React.ReactNode) => React.ReactNode
  visual?: boolean
  label?: string
  summary?: React.ReactNode
  extra?: React.ReactNode
}) {
  const [mobile, setMobile] = useState(false)
  const resize = useEffectEvent((matches: boolean) => {
    setMobile(matches)
    setOpen(!matches)
  })
  useEffect(() => {
    const mq = matchMedia("(max-width:760px)")
    const update = () => resize(mq.matches)
    if (mq.matches) update()
    mq.addEventListener("change", update)
    return () => mq.removeEventListener("change", update)
  }, [])
  const [avif, setAvif] = useState(false)
  useEffect(() => {
    if (!spec.id.startsWith("batch-") || typeof OffscreenCanvas === "undefined")
      return
    let active = true
    const canvas = new OffscreenCanvas(1, 1)
    if (canvas.getContext("2d"))
      void canvas
        .convertToBlob({ type: "image/avif" })
        .then((b) => {
          if (active) setAvif(b.type === "image/avif")
        })
        .catch(() => {})
    return () => {
      active = false
    }
  }, [spec.id])
  const sections = spec.sections ?? [
    { title: "Settings", keys: spec.fields.map((f) => f.key) },
  ]
  function visible(key: string) {
    if (spec.id.startsWith("batch-")) {
      if (key === "longest") return options.resize === "Max size"
      if (key === "percent") return options.resize === "Percent"
      if (key === "width" || key === "height") return options.resize === "Exact"
      if (key === "quality") return options.format !== "PNG"
      if (key === "backgroundColor")
        return ["JPEG", "Same"].includes(String(options.format))
    }
    if (spec.id === "image-resize")
      return key === "percent"
        ? options.mode === "Percentage"
        : ["width", "height"].includes(key)
          ? options.mode !== "Percentage"
          : true
    if (!isStudio(spec.id)) return true
    if (key === "palette" || key === "angle")
      return options.background === "Gradient"
    if (key === "startColor")
      return (
        options.background === "Solid" ||
        (options.background === "Gradient" && options.palette === "Custom")
      )
    if (key === "endColor")
      return options.background === "Gradient" && options.palette === "Custom"
    if (key === "address") return options.frame === "Browser"
    if (key === "theme") return options.frame !== "None"
    if (key === "position" || key === "captionColor") return !!options.caption
    return true
  }
  const controls = (
    <FieldGroup>
      {sections
        .filter(
          (s) => s.keys.length && (s.title !== "Export" || !isStudio(spec.id)),
        )
        .map((s) => (
          <FieldSet key={s.title} className="side-section">
            <FieldLegend>{s.title}</FieldLegend>
            {sectionStart?.(s.title)}
            {s.keys.filter(visible).map((key) => {
              const f = spec.fields.find((f) => f.key === key)
              return (
                f && (
                  <Control
                    key={key}
                    f={f}
                    disabledChoices={
                      spec.id.startsWith("batch-") &&
                      f.key === "format" &&
                      !avif
                        ? ["AVIF"]
                        : undefined
                    }
                    value={options[key]}
                    change={change}
                    slider={
                      f.type === "number" &&
                      (visual || (f.max - f.min) / f.step <= 500) &&
                      !["width", "height"].includes(key)
                    }
                    visual={visual}
                  />
                )
              )
            })}
            {s.title === "Size" && extra}
          </FieldSet>
        ))}
    </FieldGroup>
  )
  const body = (
    <>
      {summary}
      {wrapControls ? wrapControls(controls) : controls}
    </>
  )
  if (mobile)
    return (
      <div className="bench-mobile-controls">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger
            render={
              <Button
                size="sm"
                variant="outline"
                data-show-options
                aria-keyshortcuts="Alt+p"
                aria-label="Show tool options"
              />
            }
          >
            <Settings2 />
            {label}
          </SheetTrigger>
          <SheetContent side="bottom" className="max-h-[75dvh] overflow-y-auto">
            <SheetHeader>
              <SheetTitle>{name} options</SheetTitle>
              <SheetDescription>
                Changes apply to this workspace.
              </SheetDescription>
            </SheetHeader>
            {body}
            <SheetFooter>
              <SheetClose render={<Button />}>Back to workspace</SheetClose>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </div>
    )
  if (!open)
    return (
      <Button
        className="reopen-inspector"
        size="sm"
        variant="outline"
        onClick={() => setOpen(true)}
        data-show-options
        aria-keyshortcuts="Alt+p"
        aria-label="Show tool options"
      >
        <Settings2 />
        {label}
      </Button>
    )
  return (
    <aside
      tabIndex={-1}
      aria-keyshortcuts="Alt+p"
      className="bench-inspector"
      aria-label={name + " options"}
    >
      {!visual && (
        <div className="side-heading">
          <strong>{name} options</strong>
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="Hide tool options"
            onClick={() => setOpen(false)}
          >
            <PanelRightClose />
          </Button>
        </div>
      )}
      {body}
    </aside>
  )
}
