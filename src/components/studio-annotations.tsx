"use client"
import { useId, useState } from "react"
import type { Mark } from "@/core/engines/annotations"
import { markTypes } from "@/core/engines/annotations"
import { Button } from "./ui/button"
import { Field, FieldGroup, FieldLabel, FieldDescription } from "./ui/field"
import { Input } from "./ui/input"
import { NativeSelect, NativeSelectOption } from "./ui/native-select"
export function StudioAnnotations({
  marks,
  index,
  select,
  save,
}: {
  marks: Mark[]
  index: number
  select: (i: number) => void
  save: (marks: Mark[]) => void
}) {
  const uid = useId(),
    [kind, setKind] = useState<Mark["type"]>("Arrow")
  const i = Math.min(index, marks.length - 1),
    m = marks[i]
  function update(p: Partial<Mark>) {
    save(marks.map((a, j) => (j === i ? { ...a, ...p } : a)))
  }
  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor={uid + "type"}>Annotation tool</FieldLabel>
        <NativeSelect
          className="w-full"
          id={uid + "type"}
          value={kind}
          onChange={(e) => setKind(e.target.value as Mark["type"])}
        >
          {markTypes.map((t) => (
            <NativeSelectOption key={t}>{t}</NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      <Button
        variant="outline"
        disabled={marks.length >= 40}
        onClick={() => {
          select(marks.length)
          save([
            ...marks,
            {
              type: kind,
              x: 25,
              y: 30,
              w: 30,
              h: 20,
              color: kind === "Cover" ? "#171717" : "#e04d42",
              text: "Note",
            },
          ])
        }}
      >
        Add annotation
      </Button>
      {m && (
        <>
          <Field>
            <FieldLabel htmlFor={uid + "edit"}>Selected annotation</FieldLabel>
            <NativeSelect
              className="w-full"
              id={uid + "edit"}
              value={i}
              onChange={(e) => select(Number(e.target.value))}
            >
              {marks.map((v, j) => (
                <NativeSelectOption value={j} key={j}>
                  {j + 1}. {v.type}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <FieldDescription>
              Click the screenshot to position the selection, or set its
              coordinates below.
            </FieldDescription>
          </Field>
          {m.type === "Text" && (
            <Field>
              <FieldLabel htmlFor={uid + "label"}>Annotation text</FieldLabel>
              <Input
                id={uid + "label"}
                value={m.text}
                maxLength={180}
                onChange={(e) => update({ text: e.target.value })}
              />
            </Field>
          )}
          {m.type !== "Pixelate" && (
            <Field>
              <FieldLabel htmlFor={uid + "color"}>Annotation color</FieldLabel>
              <Input
                id={uid + "color"}
                type="color"
                value={m.color}
                onChange={(e) => update({ color: e.target.value })}
              />
            </Field>
          )}
          <div className="grid grid-cols-2 gap-3">
            {(["x", "y", "w", "h"] as const).map((k, n) => {
              const min = n < 2 ? 0 : 1,
                max = 100 - m[(["w", "h", "x", "y"] as const)[n]]
              return (
                <Field key={k}>
                  <FieldLabel htmlFor={uid + k}>
                    {["Left (%)", "Top (%)", "Width (%)", "Height (%)"][n]}
                  </FieldLabel>
                  <Input
                    id={uid + k}
                    type="number"
                    min={min}
                    max={max}
                    step={1}
                    value={m[k]}
                    onChange={(e) => {
                      const v = e.target.valueAsNumber
                      if (Number.isInteger(v) && v >= min && v <= max)
                        update({ [k]: v })
                    }}
                  />
                </Field>
              )
            })}
          </div>
          <Button
            variant="outline"
            onClick={() => {
              save(marks.filter((_, j) => i !== j))
              select(Math.max(0, i - 1))
            }}
          >
            Remove annotation
          </Button>
        </>
      )}
    </FieldGroup>
  )
}
