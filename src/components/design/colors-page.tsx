"use client"
import { useEffect, useState } from "react"
import chroma from "chroma-js"
import { BenchFrame } from "../bench-frame"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { CopyButton } from "../copy-button"
import { ChoiceRow } from "../inspector"
import { Amount } from "../codes/controls"
import { colorModes, harmonies } from "@/core/engines/colors-specs"
import { colorSet } from "@/core/engines/colors"
export function ColorsPage({ id }: { id: string }) {
  const [color, setColor] = useState("#7b9cff"),
    [draft, edit] = useState(color),
    [mode, setMode] = useState(
      id === "color-tools" ? "Convert" : "Palette generator",
    ),
    [harmony, setHarmony] = useState("Complementary"),
    [count, setCount] = useState(5),
    [notice, tell] = useState("")
  const report = colorSet({ color, mode, harmony, count }),
    v = report.values
  function useColor(value: string) {
    edit(value)
    if (chroma.valid(value)) setColor(chroma(value).hex())
  }
  async function copy(s: string) {
    try {
      await navigator.clipboard.writeText(s)
      tell("Copied " + s)
    } catch {
      tell("Clipboard unavailable.")
    }
  }
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const eye = mounted
    ? (
        window as Window & {
          EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> }
        }
      ).EyeDropper
    : undefined
  function swatches(colors: string[], apply = false) {
    return (
      <div className="flex flex-wrap gap-2">
        {colors.map((c, i) => (
          <div key={i}>
            <Button
              variant="outline"
              aria-label={c + ", copy"}
              onClick={() => copy(c)}
            >
              <span className="size-5 rounded" style={{ background: c }} />
              {c}
            </Button>
            {apply && (
              <Button size="sm" variant="ghost" onClick={() => useColor(c)}>
                Use
              </Button>
            )}
          </div>
        ))}
      </div>
    )
  }
  return (
    <BenchFrame
      id={id}
      status={notice || v.HEX + " · " + v.RGB + " · " + v.HSL}
      commands={
        <Button size="sm" onClick={() => useColor(chroma.random().hex())}>
          Random
        </Button>
      }
    >
      <div className="tool-stage">
        <ChoiceRow
          label="Mode"
          values={colorModes}
          value={mode}
          set={setMode}
        />
        <section className="panel">
          <div className="toolbar">
            <input
              type="color"
              aria-label="Pick color"
              value={chroma(color).hex("rgb")}
              onChange={(e) => useColor(e.target.value)}
            />
            <Input
              aria-label="Color value"
              value={draft}
              onChange={(e) => useColor(e.target.value)}
            />
            {eye && (
              <Button
                variant="outline"
                onClick={async () => {
                  try {
                    useColor((await new eye().open()).sRGBHex)
                  } catch {}
                }}
              >
                Pick a color from the screen
              </Button>
            )}
          </div>
          {mode === "Convert" ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                {(["Hue", "Saturation", "Lightness", "Alpha"] as const).map(
                  (label, i) => (
                    <Amount
                      key={label}
                      label={label}
                      min={0}
                      max={i === 0 ? 360 : 100}
                      value={Math.round(
                        [v.h, v.s * 100, v.l * 100, v.alpha * 100][i],
                      )}
                      change={(n) => {
                        const values = [v.h, v.s, v.l, v.alpha]
                        values[i] = i === 0 ? n : n / 100
                        useColor(
                          chroma
                            .hsl(values[0], values[1], values[2])
                            .alpha(values[3])
                            .hex(),
                        )
                      }}
                    />
                  ),
                )}
              </div>
              {(["HEX", "RGB", "HSL", "HSV", "CSS var"] as const).map((k) => (
                <div key={k} className="toolbar">
                  <b>{k}</b>
                  <code>{v[k]}</code>
                  <CopyButton label={"Copy " + k} text={v[k]} />
                </div>
              ))}
              <h3>Tints</h3>
              {swatches(report.tints)}
              <h3>Shades</h3>
              {swatches(report.shades)}
            </>
          ) : (
            <>
              {mode !== "Scale" && (
                <ChoiceRow
                  label="Harmony"
                  values={harmonies}
                  value={harmony}
                  set={setHarmony}
                />
              )}{" "}
              {mode === "Palette generator" && (
                <Amount
                  label="Palette size"
                  min={2}
                  max={16}
                  value={count}
                  change={setCount}
                />
              )}{" "}
              {swatches(report.colors, true)}
              <CopyButton label="Copy CSS" text={report.css} />
              <pre>{report.css}</pre>
            </>
          )}
        </section>
      </div>
    </BenchFrame>
  )
}
