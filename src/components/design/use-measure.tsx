"use client"
import { useState, useMemo } from "react"
import { describeTool, type Options } from "@/core"
import type { Option } from "@/core/types"
import { measure } from "@/core/engines/measure"
import { Field, FieldLabel } from "../ui/field"
import { Input } from "../ui/input"
import { MenuSelect } from "../menu-select"
import { Checkbox } from "../ui/checkbox"
export function useMeasure(id: string) {
  const spec = describeTool(id),
    [o, O] = useState<Options>(() =>
      Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
    ),
    patch = (v: Options) => O((p) => ({ ...p, ...v })),
    change = (key: string, value: Option) => patch({ [key]: value }),
    r = useMemo(() => {
      try {
        if (
          spec.fields.some(
            (f) =>
              f.type === "number" &&
              (o[f.key] === "" ||
                !Number.isFinite(Number(o[f.key])) ||
                Number(o[f.key]) < f.min ||
                Number(o[f.key]) > f.max),
          )
        )
          throw new Error("Enter a number within the field limits.")
        return { ...measure(id, o), error: "" }
      } catch (e) {
        return {
          value: "",
          rows: [],
          status: "Check the inputs",
          error: e instanceof Error ? e.message : "Invalid values.",
        }
      }
    }, [id, o, spec])
  const field = (key: string) => {
    const f = spec.fields.find((f) => f.key === key)!
    return (
      <Field
        key={key}
        orientation={f.type === "boolean" ? "horizontal" : "vertical"}
      >
        <FieldLabel htmlFor={"measurement-" + key}>{f.label}</FieldLabel>
        {f.type === "select" ? (
          <MenuSelect
            label={f.label}
            id={"measurement-" + key}
            value={String(o[key])}
            options={f.choices}
            change={(s) => change(key, s)}
          />
        ) : f.type === "boolean" ? (
          <Checkbox
            id={"measurement-" + key}
            checked={!!o[key]}
            onCheckedChange={(b) => change(key, !!b)}
          />
        ) : (
          <Input
            id={"measurement-" + key}
            type={f.type === "number" ? "number" : "text"}
            {...(f.type === "number"
              ? { min: f.min, max: f.max, step: f.step }
              : {})}
            value={String(o[key])}
            onChange={(e) =>
              change(
                key,
                f.type === "number" && e.target.value !== ""
                  ? Number(e.target.value)
                  : e.target.value,
              )
            }
          />
        )}
      </Field>
    )
  }
  return { spec, o, patch, change, r, field }
}
