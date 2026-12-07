"use client"
import {
  RotateCcw,
  RotateCw,
  FlipHorizontal2,
  FlipVertical2,
} from "lucide-react"
import { Amount, ColorPair } from "./codes/controls"
import { ChoiceRow } from "./inspector"
import { Button } from "./ui/button"
import { Checkbox } from "./ui/checkbox"
import {
  Field,
  FieldLabel,
  FieldSet,
  FieldLegend,
  FieldGroup,
} from "./ui/field"
import { anchors, ratios } from "@/core/engines/transform-specs"
import type { Options, Option } from "@/core/types"
export function TransformPanel({
  o,
  change,
}: {
  o: Options
  change: (k: string, v: Option) => void
}) {
  const amount = (k: string, label: string, max: number, step = 1, min = 0) => (
    <Amount
      label={label}
      value={Number(o[k])}
      min={min}
      max={max}
      step={step}
      unit="%"
      change={(n) => change(k, n)}
    />
  )
  return (
    <FieldGroup className="doc-settings">
      <FieldSet>
        <FieldLegend>Rotate &amp; flip</FieldLegend>
        <div className="stamp-presets">
          {[
            ["Rotate left", RotateCcw],
            ["Rotate right", RotateCw],
            ["Flip horizontally", FlipHorizontal2],
            ["Flip vertically", FlipVertical2],
          ].map(([label, Icon], i) => {
            const Glyph = Icon as typeof RotateCcw
            return (
              <Button
                key={i}
                title={String(label)}
                aria-label={String(label)}
                size="icon-sm"
                variant="outline"
                aria-pressed={
                  i >= 2 ? !!o[i === 2 ? "flipX" : "flipY"] : undefined
                }
                onClick={() =>
                  i < 2
                    ? change(
                        "angle",
                        String((Number(o.angle) + (i === 0 ? 270 : 90)) % 360),
                      )
                    : change(
                        i === 2 ? "flipX" : "flipY",
                        !o[i === 2 ? "flipX" : "flipY"],
                      )
                }
              >
                <Glyph />
              </Button>
            )
          })}
          <span>{o.angle}°</span>
        </div>
      </FieldSet>
      <FieldSet>
        <FieldLegend>Crop</FieldLegend>
        <ChoiceRow
          label="Crop ratio"
          values={ratios}
          value={String(o.crop)}
          set={(s) => change("crop", s)}
        />
        {o.crop !== "Original" && (
          <ChoiceRow
            label="Keep"
            values={anchors}
            value={String(o.anchor)}
            set={(s) => change("anchor", s)}
          />
        )}
      </FieldSet>
      <FieldSet>
        <FieldLegend>Frame</FieldLegend>
        {o.crop !== "Circle" && amount("radius", "Rounded corners", 50)}
        {amount("border", "Border", 10, 0.5)}
        {!!o.border && (
          <ColorPair
            label="Border color"
            value={String(o.borderColor)}
            change={(s) => change("borderColor", s)}
          />
        )}
        {amount("padding", "Padding", 40)}
        {amount("shadow", "Shadow", 12)}
        <Field orientation="horizontal">
          <Checkbox
            id="xf-bg"
            checked={!!o.transparent}
            onCheckedChange={(v) => change("transparent", v === true)}
          />
          <FieldLabel htmlFor="xf-bg">Transparent background</FieldLabel>
        </Field>
        {!o.transparent && (
          <ColorPair
            label="Background color"
            value={String(o.backgroundColor)}
            change={(s) => change("backgroundColor", s)}
          />
        )}
      </FieldSet>
      <FieldSet>
        <FieldLegend>Export</FieldLegend>
        <ChoiceRow
          label="Format"
          values={["PNG", "JPG", "WebP"]}
          value={String(o.format)}
          set={(s) => change("format", s)}
        />
        {o.format !== "PNG" && amount("quality", "Quality", 100, 1, 1)}
        {o.format === "JPG" && o.transparent && (
          <small>JPG has no transparency. White is used.</small>
        )}
      </FieldSet>
    </FieldGroup>
  )
}
