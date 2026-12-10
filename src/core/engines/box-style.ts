import { channels } from "./style"
import { corners, type Shadow } from "./box-style-specs"
import type { Engine, Options } from "../types"
export function boxStyle(o: Options) {
  const layers: Shadow[] = JSON.parse(String(o.layers))
  if (!Array.isArray(layers) || layers.length > 32)
    throw new Error("Use at most 32 shadow layers.")
  const unit = (n: number) => (o.units === "rem" ? n / 16 + "rem" : n + "px")
  const boxShadow =
    layers
      .map((layer) => {
        for (const [key, min, max] of [
          ["x", -100, 100],
          ["y", -100, 100],
          ["blur", 0, 200],
          ["spread", -100, 100],
          ["opacity", 0, 100],
        ] as const) {
          const value = layer[key]
          if (!Number.isInteger(value) || value < min || value > max)
            throw new Error("Invalid shadow " + key)
        }
        if (typeof layer.inset !== "boolean")
          throw new Error("Invalid inset value.")
        return (
          (layer.inset ? "inset " : "") +
          [layer.x, layer.y, layer.blur, layer.spread].map(unit).join(" ") +
          " rgb(" +
          channels(layer.color).join(" ") +
          " / " +
          layer.opacity / 100 +
          ")"
        )
      })
      .join(",\n    ") || "none"
  const values = corners.map((_, i) => Number(o["corner" + i])),
    borderRadius = (values.every((v) => v === values[0]) ? [values[0]] : values)
      .map(unit)
      .join(" ")
  return {
    boxShadow,
    borderRadius,
    css:
      "box-shadow:\n    " +
      boxShadow +
      ";\nborder-radius: " +
      borderRadius +
      ";",
  }
}
export const runBoxStyle: Engine = (_, o) => ({
  value: boxStyle(o).css,
  mime: "text/css",
  filename: "box.css",
})
