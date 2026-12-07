"use client"
import { useRef } from "react"
import { ArrowUp, ArrowDown, Trash2, Plus, GripVertical } from "lucide-react"
import {
  Field,
  FieldSet,
  FieldLegend,
  FieldGroup,
  FieldLabel,
} from "./ui/field"
import { Checkbox } from "./ui/checkbox"
import { Input } from "./ui/input"
import { Button } from "./ui/button"
import { ChoiceRow } from "./inspector"
import { Amount, ColorPair } from "./codes/controls"
import { useObjectUrl } from "./use-image-job"
import type { Spec, Options, Option } from "@/core/types"
import type { useLocalImages } from "./use-local-images"
function SmallImage({ f }: { f: File }) {
  const u = useObjectUrl(f)
  return u ? <img src={u} alt="" width={32} height={32} /> : null
}
export function ComposeControls({
  spec,
  o,
  change,
  state,
  add,
  patch,
}: {
  spec: Spec
  o: Options
  change: (k: string, v: Option) => void
  state: ReturnType<typeof useLocalImages>
  add: () => void
  patch: (o: Options) => void
}) {
  const id = spec.id,
    split = id === "image-split",
    sprite = id === "sprite-sheet-generator",
    sheet = id === "contact-sheet",
    vert = o.layout === "Stacked",
    drag = useRef(-1),
    f = (k: string) => spec.fields.find((f) => f.key === k)!,
    txt = (k: string) => {
      const a = f(k)
      return (
        <Field>
          <FieldLabel htmlFor={"cp-" + k}>{a.label}</FieldLabel>
          <Input
            id={"cp-" + k}
            type={a.type === "number" ? "number" : "text"}
            min={a.type === "number" ? a.min : undefined}
            max={a.type === "number" ? a.max : undefined}
            value={String(o[k])}
            onChange={(e) =>
              change(
                k,
                a.type === "number" && e.target.value !== ""
                  ? e.target.valueAsNumber
                  : e.target.value,
              )
            }
          />
        </Field>
      )
    },
    amt = (k: string, unit: string) => {
      const a = f(k)
      return a.type === "number" ? (
        <Amount
          label={a.label}
          min={a.min}
          max={a.max}
          step={a.step}
          unit={unit}
          value={Number(o[k])}
          change={(n) => change(k, n)}
        />
      ) : null
    },
    check = (k: string, label?: string) => (
      <Field orientation="horizontal">
        <Checkbox
          id={"cp-" + k}
          checked={!!o[k]}
          onCheckedChange={(v) => change(k, v === true)}
        />
        <FieldLabel htmlFor={"cp-" + k}>{label || f(k).label}</FieldLabel>
      </Field>
    ),
    choice = (k: string, values?: string[]) => {
      const a = f(k)
      return a.type === "select" ? (
        <ChoiceRow
          label={a.label}
          values={values || a.choices}
          value={String(o[k])}
          set={(v) => change(k, v)}
        />
      ) : null
    }
  return (
    <FieldGroup className="doc-settings">
      <FieldSet>
        <FieldLegend>{sheet || split ? "Grid" : "Layout"}</FieldLegend>
        {split ? (
          <>
            <div className="stamp-presets">
              {[
                [3, 1],
                [2, 2],
                [3, 3],
                [1, 2],
                [4, 4],
              ].map(([c, r]) => (
                <Button
                  size="sm"
                  variant={
                    o.cols === c && o.rows === r ? "secondary" : "outline"
                  }
                  key={c + "x" + r}
                  onClick={() => patch({ cols: c, rows: r })}
                >
                  {c} × {r}
                </Button>
              ))}
            </div>
            <div className="stamp-fields">
              {txt("cols")}
              {txt("rows")}
            </div>
          </>
        ) : sheet ? (
          <>
            {txt("cols")}
            {amt("cell", "px")}
            {amt("gap", "px")}
            {check("labels")}
            {txt("title")}
            <ColorPair
              label="Background"
              value={String(o.bg)}
              change={(s) => change("bg", s)}
            />
          </>
        ) : sprite ? (
          <>
            {choice("layout")}
            {o.layout === "Uniform grid" && txt("cols")}
            {amt("gap", "px")}
          </>
        ) : (
          <>
            {choice("layout")}
            {check("match", vert ? "Match widths" : "Match heights")}
            {choice(
              "align",
              vert ? ["Left", "Center", "Right"] : ["Top", "Center", "Bottom"],
            )}
            {amt("gap", "px")}
            {check("transparent")}
            {!o.transparent && (
              <ColorPair
                label="Background"
                value={String(o.bg)}
                change={(s) => change("bg", s)}
              />
            )}
          </>
        )}
      </FieldSet>
      {sprite ? (
        <FieldSet>
          <FieldLegend>CSS</FieldLegend>
          {txt("prefix")}
        </FieldSet>
      ) : (
        <FieldSet>
          <FieldLegend>Output</FieldLegend>
          {choice("format")}
          {split && o.format !== "PNG" && amt("quality", "%")}
        </FieldSet>
      )}
      {!split && (
        <FieldSet>
          {!sheet && (
            <FieldLegend>
              {(sprite ? "Sprites" : "Order") + " (" + state.files.length + ")"}
            </FieldLegend>
          )}
          {!sheet && (
            <ol className="compose-order">
              {state.files.map((file, i) => (
                <li
                  key={i}
                  draggable={!sprite}
                  onDragStart={() => {
                    drag.current = i
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    state.move(drag.current, i)
                    drag.current = -1
                  }}
                >
                  {!sprite && (
                    <>
                      <GripVertical size={12} />
                      <b>{i + 1}</b>
                      <SmallImage f={file} />
                    </>
                  )}
                  <span title={file.name}>
                    {sprite
                      ? "." +
                        String(o.prefix) +
                        "-" +
                        file.name.replace(/\.[^.]+$/, "")
                      : file.name}
                  </span>
                  {!sprite && (
                    <>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label={"Move up " + file.name}
                        disabled={!i}
                        onClick={() => state.move(i, i - 1)}
                      >
                        <ArrowUp />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label={"Move down " + file.name}
                        disabled={i === state.files.length - 1}
                        onClick={() => state.move(i, i + 1)}
                      >
                        <ArrowDown />
                      </Button>
                    </>
                  )}
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={"Remove " + file.name}
                    onClick={() => state.remove(i)}
                  >
                    <Trash2 />
                  </Button>
                </li>
              ))}
            </ol>
          )}
          <Button variant="outline" onClick={add}>
            <Plus /> Add images{sheet ? " (" + state.files.length + ")" : ""}
          </Button>
        </FieldSet>
      )}
    </FieldGroup>
  )
}
