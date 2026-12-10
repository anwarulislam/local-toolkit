"use client"
import { useState } from "react"
import { gradient } from "@/core/engines/gradient"
import { gradients, makeStops } from "@/core/engines/gradient-specs"
import { runTool } from "@/core"
import { BenchFrame } from "../bench-frame"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { CopyButton } from "../copy-button"
import { Amount, ColorPair } from "../codes/controls"
import { ChoiceRow } from "../inspector"
import { downloadResult } from "../pdf/use-document"
export function GradientPage({ id }: { id: string }) {
  const [type, T] = useState("Linear"),
    [angle, A] = useState(135),
    [stops, S] = useState(makeStops(gradients.Dusk)),
    [width, W] = useState(1920),
    [height, H] = useState(1080),
    [error, E] = useState("")
  const o = { type, angle, stops: JSON.stringify(stops), width, height },
    css = gradient(o).css
  async function save() {
    try {
      const r = await runTool(id, "", { ...o, format: "PNG" })
      downloadResult(r.value, r.mime, r.filename)
      E("")
    } catch (e) {
      E(String(e))
    }
  }
  return (
    <BenchFrame
      id={id}
      status={error || css}
      commands={
        <>
          <Button
            variant="outline"
            onClick={() =>
              S(
                stops.map((s) => ({
                  ...s,
                  color:
                    "#" +
                    crypto
                      .getRandomValues(new Uint8Array(3))
                      .reduce(
                        (a, n) => a + n.toString(16).padStart(2, "0"),
                        "",
                      ),
                })),
              )
            }
          >
            Randomize
          </Button>
          <CopyButton label="Copy CSS" text={"background: " + css + ";"} />
          <Button onClick={save}>PNG</Button>
        </>
      }
    >
      <div className="tool-stage grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <section className="panel">
          <div className="min-h-72 rounded-md" style={{ background: css }} />
          <pre>{"background: " + css + ";"}</pre>
        </section>
        <section className="panel">
          <ChoiceRow
            label="Type"
            values={["Linear", "Radial", "Conic"]}
            value={type}
            set={T}
          />
          {type !== "Radial" && (
            <Amount label="Angle" min={0} max={360} value={angle} change={A} />
          )}
          <h3>Stops</h3>
          {stops.map((s, i) => (
            <div key={i} className="grid gap-2">
              <ColorPair
                label="Stop color"
                value={s.color}
                change={(v) => {
                  if (/^#[\da-f]{6}$/i.test(v))
                    S(stops.map((r, j) => (i === j ? { ...r, color: v } : r)))
                }}
              />
              <label>
                Position (%)
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={s.position}
                  onChange={(e) =>
                    S(
                      stops.map((r, j) =>
                        i === j
                          ? {
                              ...r,
                              position: Math.max(
                                0,
                                Math.min(100, +e.target.value),
                              ),
                            }
                          : r,
                      ),
                    )
                  }
                />
              </label>
              <Button
                size="sm"
                variant="ghost"
                disabled={stops.length <= 2}
                onClick={() => S(stops.filter((_, j) => i !== j))}
              >
                Remove stop
              </Button>
            </div>
          ))}
          <Button
            variant="outline"
            disabled={stops.length >= 32}
            onClick={() => S([...stops, { color: "#ffffff", position: 50 }])}
          >
            Add stop
          </Button>
          <h3>Presets</h3>
          <div className="toolbar">
            {Object.entries(gradients).map(([k, colors]) => (
              <Button
                variant="outline"
                key={k}
                onClick={() => S(makeStops(colors))}
              >
                {k}
              </Button>
            ))}
          </div>
          <h3>Export image</h3>
          <label>
            Width
            <Input
              type="number"
              value={width}
              onChange={(e) => W(+e.target.value)}
            />
          </label>
          <label>
            Height
            <Input
              type="number"
              value={height}
              onChange={(e) => H(+e.target.value)}
            />
          </label>
        </section>
      </div>
    </BenchFrame>
  )
}
