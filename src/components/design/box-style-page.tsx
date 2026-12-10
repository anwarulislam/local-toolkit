"use client"
import { useState } from "react"
import { boxStyle } from "@/core/engines/box-style"
import { shadows, corners, type Shadow } from "@/core/engines/box-style-specs"
import { BenchFrame } from "../bench-frame"
import { CopyButton } from "../copy-button"
import { Amount, ColorPair } from "../codes/controls"
import { Button } from "../ui/button"
import { Checkbox } from "../ui/checkbox"
import { ChoiceRow } from "../inspector"
export function BoxStylePage({ id }: { id: string }) {
  const [layers, setLayers] = useState(shadows.Large),
    [active, select] = useState(0),
    [linked, link] = useState(id === "css-shadow"),
    [radius, setRadius] = useState(
      id === "css-shadow" ? [12, 12, 12, 12] : [40, 8, 40, 8],
    ),
    [units, setUnits] = useState("px"),
    [surface, setSurface] = useState("#f4f5f7"),
    [box, setBox] = useState("#ffffff")
  const { css, boxShadow, borderRadius } = boxStyle({
      layers: JSON.stringify(layers),
      units,
      ...Object.fromEntries(radius.map((v, i) => ["corner" + i, v])),
    }),
    current = layers[active]
  const update = (patch: Partial<Shadow>) =>
    setLayers(
      layers.map((layer, i) => (i === active ? { ...layer, ...patch } : layer)),
    )
  return (
    <BenchFrame
      id={id}
      status={layers.length + " shadow layers"}
      commands={<CopyButton label="Copy CSS" text={css} />}
    >
      <div className="tool-stage grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <section className="panel">
          <div
            className="grid min-h-80 place-items-center rounded-md"
            style={{ background: surface }}
          >
            <div
              className="h-32 w-40"
              style={{ background: box, boxShadow, borderRadius }}
            />
          </div>
          <pre className="whitespace-pre-wrap">{css}</pre>
        </section>
        <section className="panel grid gap-3">
          <h3>Shadow layers</h3>
          <div className="toolbar">
            {layers.map((_, i) => (
              <Button
                variant={i === active ? "default" : "outline"}
                key={i}
                onClick={() => select(i)}
              >
                Layer {i + 1}
              </Button>
            ))}
            <Button
              variant="outline"
              disabled={layers.length >= 32}
              onClick={() => {
                setLayers([...layers, shadows.Subtle[0]])
                select(layers.length)
              }}
            >
              Add layer
            </Button>
          </div>
          {current && (
            <>
              {(
                [
                  ["x", "Offset X", -100, 100],
                  ["y", "Offset Y", -100, 100],
                  ["blur", "Blur", 0, 200],
                  ["spread", "Spread", -100, 100],
                  ["opacity", "Opacity", 0, 100],
                ] as const
              ).map(([key, label, min, max]) => (
                <Amount
                  key={key}
                  label={label}
                  unit={key === "opacity" ? "%" : "px"}
                  min={min}
                  max={max}
                  value={current[key]}
                  change={(v) => update({ [key]: v })}
                />
              ))}
              <span>Color</span>
              <ColorPair
                label="Shadow color"
                value={current.color}
                change={(color) =>
                  /^#[a-f\d]{6}$/i.test(color) && update({ color })
                }
              />
              <label>
                <Checkbox
                  checked={current.inset}
                  onCheckedChange={(v) => update({ inset: v === true })}
                />{" "}
                Inset
              </label>
              <Button
                variant="outline"
                onClick={() => {
                  setLayers(layers.filter((_, i) => i !== active))
                  select(Math.max(0, active - 1))
                }}
              >
                Delete layer
              </Button>
            </>
          )}
          <h3>Border radius</h3>
          <Button
            variant="outline"
            onClick={() => {
              if (!linked) setRadius(Array(4).fill(radius[0]))
              link(!linked)
            }}
          >
            {linked ? "Unlink corners" : "Link corners"}
          </Button>
          {(linked ? ["All corners"] : corners).map((label, i) => (
            <Amount
              key={label}
              label={label}
              value={radius[i]}
              unit="px"
              min={0}
              max={120}
              change={(v) =>
                setRadius(radius.map((n, j) => (linked || i === j ? v : n)))
              }
            />
          ))}
          <h3>Preview &amp; output</h3>
          <span>Surface</span>
          <ColorPair
            label="Surface color"
            value={surface}
            change={setSurface}
          />
          <span>Box</span>
          <ColorPair label="Box color" value={box} change={setBox} />
          <ChoiceRow
            label="Units"
            value={units}
            values={["px", "rem"]}
            set={setUnits}
          />
          <h3>Presets</h3>
          <div className="toolbar">
            {Object.entries(shadows).map(([name, value]) => (
              <Button
                variant="outline"
                key={name}
                onClick={() => {
                  setLayers(value)
                  select(0)
                }}
              >
                {name}
              </Button>
            ))}
          </div>
        </section>
      </div>
    </BenchFrame>
  )
}
