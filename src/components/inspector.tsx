"use client"
import { Slider } from "./ui/slider"
import { useEffect, useId, useState } from "react"
import { PanelRightClose, Settings2 } from "lucide-react"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardAction,
} from "./ui/card"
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
import { NativeSelect, NativeSelectOption } from "./ui/native-select"
import { Checkbox } from "./ui/checkbox"
import { Button } from "./ui/button"
import { Input } from "./ui/input"
import type { Spec, Field as Definition, Option, Options } from "@/core/types"
function Control({
  f,
  value,
  change,
  slider = false,
}: {
  slider?: boolean
  f: Definition
  value: Option
  change: (key: string, v: Option) => void
}) {
  const id = useId()
  return (
    <Field orientation={f.type === "boolean" ? "horizontal" : "vertical"}>
      <FieldLabel htmlFor={id}>{f.label}</FieldLabel>
      {f.type === "select" ? (
        <NativeSelect
          className="w-full"
          id={id}
          value={String(value)}
          onChange={(e) => change(f.key, e.target.value)}
        >
          {f.choices.map((v) => (
            <NativeSelectOption key={v}>{v}</NativeSelectOption>
          ))}
        </NativeSelect>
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
export function Inspector({
  name,
  spec,
  options,
  change,
  open,
  setOpen,
  wrapControls,
}: {
  wrapControls?: (controls: React.ReactNode) => React.ReactNode
  name: string
  spec: Spec
  options: Options
  change: (key: string, v: Option) => void
  open: boolean
  setOpen: (v: boolean) => void
}) {
  const [mobile, setMobile] = useState(false)
  useEffect(() => {
    const mq = matchMedia("(max-width:760px)")
    const update = () => setMobile(mq.matches)
    update()
    mq.addEventListener("change", update)
    return () => mq.removeEventListener("change", update)
  }, [])
  const fields = spec.sections ?? [
    { title: "Parameters", keys: spec.fields.map((f) => f.key) },
  ]
  function visible(key: string) {
    if (spec.id !== "screenshot-studio") return true
    if (key === "palette" || key === "angle")
      return options.background === "Gradient"
    if (key === "startColor")
      return (
        options.background === "Solid" ||
        (options.background === "Gradient" && options.palette === "Custom")
      )
    if (key === "endColor")
      return options.background === "Gradient" && options.palette === "Custom"
    if (key === "theme") return options.frame !== "None"
    if (key === "position" || key === "captionColor") return !!options.caption
    return true
  }
  const controls = (
    <FieldGroup>
      {fields.map((section) => (
        <FieldSet key={section.title}>
          <FieldLegend>{section.title}</FieldLegend>
          {section.keys.filter(visible).map((key) => {
            const f = spec.fields.find((f) => f.key === key)
            return (
              f && (
                <Control
                  slider={spec.id === "screenshot-studio"}
                  key={key}
                  f={f}
                  value={options[key]}
                  change={change}
                />
              )
            )
          })}
        </FieldSet>
      ))}
    </FieldGroup>
  )
  const content = wrapControls ? wrapControls(controls) : controls
  const trigger = (
    <Button
      variant="outline"
      aria-label="Show tool options"
      onClick={() => setOpen(true)}
    >
      <Settings2 data-icon="inline-start" />
      Tool options
    </Button>
  )
  if (mobile)
    return (
      <div className="inspector-toggle">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger render={trigger} />
          <SheetContent side="right" className="max-h-dvh overflow-y-auto">
            <SheetHeader>
              <SheetTitle>{name} options</SheetTitle>
              <SheetDescription>
                Adjust settings for this tool.
              </SheetDescription>
            </SheetHeader>
            <div className="px-4">{content}</div>
            <SheetFooter>
              <SheetClose render={<Button />}>Back to workspace</SheetClose>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </div>
    )
  if (!open) return <div className="inspector-toggle">{trigger}</div>
  return (
    <aside className="tool-inspector" aria-label={name + " options"}>
      <Card>
        <CardHeader>
          <CardTitle>Tool options</CardTitle>
          <CardDescription>{name}</CardDescription>
          <CardAction>
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="Hide tool options"
              onClick={() => setOpen(false)}
            >
              <PanelRightClose />
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>{content}</CardContent>
      </Card>
    </aside>
  )
}
