"use client"
import {
  RotateCw,
  RotateCcw,
  FlipHorizontal2,
  FlipVertical2,
  ChevronUp,
  ChevronDown,
  Eye,
  EyeOff,
  Trash2,
} from "lucide-react"
import { aspect, centered, type Size } from "@/core/engines/photo-geometry"
import {
  turnPhoto,
  oriented,
  resetGeometry,
  neutral,
  textLayer,
  type Photo,
  type Layer,
  type Tool,
} from "@/core/engines/photo-model"
import { looks, photoRatios, adjustments } from "@/core/engines/photo-specs"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { Checkbox } from "../ui/checkbox"
import { Amount, ColorPair } from "../codes/controls"
import { ChoiceRow } from "../inspector"
import { MenuSelect } from "../menu-select"
import type { Update } from "./stage"
const turns = [
  ["left", "Rotate left 90°", RotateCcw],
  ["right", "Rotate right 90°", RotateCw],
  ["horizontal", "Flip horizontal", FlipHorizontal2],
  ["vertical", "Flip vertical", FlipVertical2],
] as const
export function PhotoPanel({
  p,
  size,
  update,
  mode,
  choose,
  selected,
  select,
  ink,
  setInk,
  weight,
  setWeight,
  insert,
}: {
  p: Photo
  size: Size
  update: Update
  mode: Tool
  choose: (m: Tool) => void
  selected: number
  select: (i: number) => void
  ink: string
  setInk: (s: string) => void
  weight: number
  setWeight: (v: number) => void
  insert: () => void
}) {
  const l = p.layers[selected],
    bounds = oriented(size, p),
    t = p.transform
  function patch(values: Partial<Layer>, key?: string) {
    update(
      {
        layers: p.layers.map((v, i) =>
          i === selected ? { ...v, ...values } : v,
        ),
      },
      key ? key + selected : undefined,
    )
  }
  function reorder(to: number) {
    const layers = p.layers.slice()
    layers.splice(selected, 1)
    layers.splice(to, 0, l)
    update({ layers })
    select(to)
  }
  const drawing = [
    "Brush",
    "Eraser",
    "Rectangle",
    "Ellipse",
    "Arrow",
    "Line",
  ].includes(mode)
  const settings = (
    k: "straighten" | "horizontal" | "vertical",
    label: string,
    n = 100,
  ) => (
    <Amount
      label={label}
      value={t[k]}
      min={-n}
      max={n}
      unit={k === "straighten" ? "°" : ""}
      change={(v) => update({ transform: { ...t, [k]: v } }, k)}
    />
  )
  const layers = (
    <section>
      <h2>Layers</h2>
      <Button variant="outline" onClick={insert}>
        Add image layer
      </Button>
      {p.layers
        .map((entry, i) => (
          <Button
            key={i}
            variant="ghost"
            aria-pressed={i === selected}
            onClick={() => select(i)}
          >
            {entry.hidden && <EyeOff />}
            {i + 1}. {entry.kind}
          </Button>
        ))
        .reverse()}
      {l && (
        <div className="photo-actions">
          <Button
            variant="outline"
            size="icon"
            aria-label="Move layer up"
            disabled={selected === p.layers.length - 1}
            onClick={() => reorder(selected + 1)}
          >
            <ChevronUp />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Move layer down"
            disabled={selected === 0}
            onClick={() => reorder(selected - 1)}
          >
            <ChevronDown />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label={l.hidden ? "Show layer" : "Hide layer"}
            onClick={() => patch({ hidden: !l.hidden })}
          >
            {l.hidden ? <EyeOff /> : <Eye />}
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Delete layer"
            onClick={() => {
              update({ layers: p.layers.filter((_, i) => i !== selected) })
              select(-1)
            }}
          >
            <Trash2 />
          </Button>
        </div>
      )}
      <small>Original photo</small>
    </section>
  )
  return (
    <div className="photo-panel">
      {mode === "Crop" ? (
        <>
          <section>
            <ChoiceRow
              label="Aspect ratio"
              values={
                photoRatios.includes(p.ratio)
                  ? photoRatios
                  : [...photoRatios, p.ratio]
              }
              value={p.ratio}
              set={(ratio) =>
                update({ ratio, crop: centered(bounds, aspect(ratio, bounds)) })
              }
            />
          </section>
          <section>
            <h2>Rotate &amp; flip</h2>
            <div className="photo-actions">
              {turns.map(([action, label, Icon]) => (
                <Button
                  key={action}
                  size="icon"
                  variant="outline"
                  title={label}
                  aria-label={label}
                  onClick={() => update(turnPhoto(p, size, action))}
                >
                  <Icon />
                </Button>
              ))}
            </div>
            {settings("straighten", "Straighten", 45)}
          </section>
          <section>
            <h2>Perspective</h2>
            {settings("vertical", "Vertical")}
            {settings("horizontal", "Horizontal")}
          </section>
          <div className="photo-apply">
            <Button
              variant="outline"
              onClick={() => update(resetGeometry(p, size))}
            >
              Reset
            </Button>
            <Button onClick={() => choose("Adjust")}>Done</Button>
          </div>
          <section>
            <small>
              Drag the handles to resize. Use arrow keys to move the focused box
              or handle. Hold Space and drag to pan.
            </small>
          </section>
        </>
      ) : mode === "Adjust" ? (
        <>
          <section>
            <div className="photo-actions">
              <h2>Adjust</h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => update({ adjust: neutral() })}
              >
                Reset adjustments
              </Button>
            </div>
          </section>
          {(
            [
              ["Light", 0, 5],
              ["Color", 5, 9],
              ["Detail", 9, 11],
              ["Effects", 11, 13],
            ] as const
          ).map(([label, a, b]) => (
            <section key={label}>
              <h2>{label}</h2>
              {adjustments.slice(a, b).map((k) => (
                <Amount
                  key={k}
                  label={k}
                  value={p.adjust[k]}
                  min={a >= 9 ? 0 : -100}
                  max={100}
                  change={(v) => update({ adjust: { ...p.adjust, [k]: v } }, k)}
                />
              ))}
            </section>
          ))}
        </>
      ) : mode === "Filters" ? (
        <section>
          <h2>Filters</h2>
          <div className="photo-grid">
            {(Object.keys(looks) as (keyof typeof looks)[]).map((filter) => (
              <Button
                key={filter}
                variant="outline"
                aria-pressed={p.filter === filter}
                onClick={() => update({ filter })}
              >
                {filter}
              </Button>
            ))}
          </div>
        </section>
      ) : mode === "Frame" ? (
        <section>
          <ChoiceRow
            label="Frame"
            values={["None", "Border", "Polaroid"]}
            value={p.frame}
            set={(frame) => update({ frame })}
          />
          {p.frame !== "None" && (
            <>
              <Amount
                label="Border"
                value={p.border}
                min={1}
                max={15}
                unit="%"
                change={(border) => update({ border }, "border")}
              />
              <ColorPair
                label="Frame color"
                value={p.mat}
                change={(mat) => update({ mat }, "mat")}
              />
            </>
          )}
          <Amount
            label="Corner radius"
            min={0}
            max={50}
            unit="%"
            value={p.radius}
            change={(radius) => update({ radius }, "radius")}
          />
        </section>
      ) : (
        <>
          {mode === "Layers" && layers}
          {drawing && (
            <section>
              <h2>{mode}</h2>
              <small>
                {mode === "Eraser"
                  ? "Drag over annotations to erase them. The base photo stays intact."
                  : "Drag on the photo to draw."}
              </small>
              {mode !== "Eraser" && (
                <ColorPair
                  label="Drawing color"
                  value={ink}
                  change={(v) => {
                    setInk(v)
                    if (l?.kind === mode) patch({ color: v }, "color")
                  }}
                />
              )}
              <Amount
                label="Stroke width"
                value={weight}
                min={1}
                max={160}
                change={(v) => {
                  setWeight(v)
                  if (l?.kind === mode) patch({ stroke: v }, "stroke")
                }}
              />
            </section>
          )}
          {mode === "Text" && (
            <section>
              <h2>Text</h2>
              <small>
                Click on the image to place text, or add it in the center.
              </small>
              <Button
                onClick={() => {
                  update({
                    layers: [...p.layers, textLayer(p.crop, "Your text")],
                  })
                  select(p.layers.length)
                  choose("Select")
                }}
              >
                Add text
              </Button>
            </section>
          )}
          {(mode === "Select" || mode === "Layers") && (
            <section>
              <h2>{l ? l.kind + " layer" : "Select & move"}</h2>
              {!l && (
                <small>
                  Choose a layer or drag an object on the photo to move it.
                </small>
              )}
              {l && (
                <>
                  {l.kind === "Text" && (
                    <>
                      <label>
                        Text
                        <Input
                          value={l.text}
                          onChange={(e) =>
                            patch({ text: e.target.value }, "text")
                          }
                        />
                      </label>
                      <MenuSelect
                        label="Font"
                        value={l.font}
                        options={[
                          "sans-serif",
                          "serif",
                          "monospace",
                          "cursive",
                          "system-ui",
                        ]}
                        change={(font) => patch({ font })}
                      />
                      <ChoiceRow
                        label="Weight"
                        values={["400", "600", "700", "900"]}
                        value={String(l.weight)}
                        set={(v) => patch({ weight: Number(v) })}
                      />
                      <ChoiceRow
                        label="Alignment"
                        values={["left", "center", "right"]}
                        value={l.align}
                        set={(v) => patch({ align: v as CanvasTextAlign })}
                      />
                      {(
                        ["italic", "shadow", "outline", "background"] as const
                      ).map((k) => (
                        <label
                          key={k}
                          className="flex items-center gap-2 capitalize"
                        >
                          <Checkbox
                            checked={l[k]}
                            onCheckedChange={(v) => patch({ [k]: v === true })}
                          />
                          {k}
                        </label>
                      ))}
                    </>
                  )}
                  {l.kind !== "Image" && l.kind !== "Eraser" && (
                    <ColorPair
                      label="Layer color"
                      value={l.color}
                      change={(color) => patch({ color }, "color")}
                    />
                  )}
                  {l.kind === "Text" && (
                    <Amount
                      label="Text size"
                      min={1}
                      max={Math.max(500, Math.round(bounds.h))}
                      value={l.h}
                      change={(h) => patch({ h }, "height")}
                    />
                  )}
                  {l.kind === "Image" && (
                    <Amount
                      label="Image width"
                      min={1}
                      max={Math.max(bounds.w, Math.round(l.w))}
                      value={Math.round(l.w)}
                      change={(w) => patch({ w, h: (w * l.h) / l.w }, "width")}
                    />
                  )}
                  <Amount
                    label="Opacity"
                    min={0}
                    max={100}
                    unit="%"
                    value={l.opacity}
                    change={(opacity) => patch({ opacity }, "opacity")}
                  />
                  {(["x", "y"] as const).map((k) => (
                    <label key={k}>
                      Position {k.toUpperCase()}
                      <Input
                        type="number"
                        value={Math.round(l[k])}
                        onChange={(e) =>
                          patch({ [k]: Number(e.target.value) }, k)
                        }
                      />
                    </label>
                  ))}
                </>
              )}
            </section>
          )}
          {mode !== "Layers" && layers}
        </>
      )}
    </div>
  )
}
