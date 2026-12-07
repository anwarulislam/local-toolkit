"use client"
import { useMeasure } from "./use-measure"
import { BenchFrame } from "../bench-frame"
import { Card } from "../ui/card"
import { Field, FieldLabel } from "../ui/field"
import { Input } from "../ui/input"
import { Button } from "../ui/button"
import { CopyButton } from "../copy-button"
import { Amount } from "../codes/controls"
import { ChoiceRow } from "../inspector"
import { NumberResults } from "../calculators/number-results"
import { standards, fox } from "@/core/engines/measure-specs"
export function MeasurePage({ id }: { id: string }) {
  const { o, r, field, change, patch } = useMeasure(id),
    aspect = id === "aspect-ratio",
    resolution = id === "resolution-calculator",
    view = id === "viewport-calculator",
    ratio = Number(o.rw) / Number(o.rh)
  return (
    <BenchFrame id={id} status={r.error || r.status}>
      <div className="worksheet-layout">
        <Card className="audio-card">
          {aspect ? (
            <>
              <strong>Ratio</strong>
              <div className="audio-times">
                {field("rw")}
                {field("rh")}
              </div>
              <div className="capture-modes">
                {standards.map((s) => (
                  <Button
                    key={s}
                    size="xs"
                    variant="outline"
                    onClick={() => {
                      const [rw, rh] = s.split(":").map(Number)
                      patch({ rw, rh })
                    }}
                  >
                    {s}
                  </Button>
                ))}
              </div>
              <strong>Dimensions</strong>
              {field("width")}
              <Field>
                <FieldLabel htmlFor="ratio-h">Height</FieldLabel>
                <Input
                  id="ratio-h"
                  type="number"
                  min="1"
                  value={Math.round(Number(o.width) / ratio) || ""}
                  onChange={(e) =>
                    change("width", Math.round(+e.target.value * ratio))
                  }
                />
              </Field>
            </>
          ) : resolution ? (
            <>
              <ChoiceRow
                label="Mode"
                values={["Print size", "Screen resolution"]}
                value={String(o.mode)}
                set={(v) => change("mode", v)}
              />
              {field("width")}
              {field("height")}
              {field(o.mode === "Print size" ? "dpi" : "diagonal")}
            </>
          ) : view ? (
            <>
              {["value", "unit", "width", "height"].map(field)}
              <small>
                1vw is 1% of viewport width. 1vh is 1% of viewport height.
              </small>
            </>
          ) : (
            <>
              {["min", "max", "from", "to", "root"].map(field)}
              <small>Root font size is usually 16px.</small>
            </>
          )}
        </Card>
        <div className="worksheet-results">
          {r.error ? (
            <Card className="audio-card" role="alert">
              {r.error}
            </Card>
          ) : (
            <>
              {!aspect && !resolution && !view && (
                <Card className="audio-card">
                  <strong>CSS</strong>
                  <code>{r.value}</code>
                  <CopyButton label="Copy CSS" text={r.value} />
                </Card>
              )}
              <NumberResults
                rows={r.rows.filter((v) => v[0] !== "Preview viewport")}
              />
              {aspect ? (
                <>
                  <Card className="audio-card">
                    <code>{r.value}</code>
                    <div
                      className="ratio-sample"
                      style={{ aspectRatio: ratio }}
                    >
                      {r.rows[0][1]}
                    </div>
                    <CopyButton label="Copy CSS" text={r.value} />
                  </Card>
                  <Card className="audio-card">
                    <strong>Common sizes at {r.rows[0][1]}</strong>
                    <div className="capture-modes">
                      {[
                        320, 640, 854, 1024, 1280, 1366, 1600, 1920, 2560, 3840,
                      ].map((w) => (
                        <Button
                          key={w}
                          variant="outline"
                          size="sm"
                          onClick={() => change("width", w)}
                        >
                          {w} × {Math.round(w / ratio)}
                        </Button>
                      ))}
                    </div>
                  </Card>
                </>
              ) : (
                !resolution &&
                !view && (
                  <Card className="audio-card">
                    <Amount
                      label="Preview viewport"
                      min={320}
                      max={1920}
                      value={Number(o.preview)}
                      change={(n) => change("preview", n)}
                      unit="px"
                      display={r.rows[2][1]}
                    />
                    <p
                      style={{
                        fontSize: parseFloat(r.rows[2][1].split("→")[1]),
                      }}
                    >
                      {fox}
                    </p>
                  </Card>
                )
              )}
            </>
          )}
        </div>
      </div>
    </BenchFrame>
  )
}
