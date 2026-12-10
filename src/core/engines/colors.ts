import chroma from "chroma-js"
import type { Engine, Options } from "../types"
export function colorValues(value: string) {
  const c = chroma(value),
    [h, s, l] = c.hsl(),
    [vh, vs, v] = c.hsv(),
    alpha = c.alpha(),
    hex = c.hex()
  return {
    HEX: hex,
    RGB: c.css("rgb"),
    HSL: c.css("hsl"),
    HSV: `hsv(${Math.round(vh || 0)}, ${Math.round(vs * 100)}%, ${Math.round(v * 100)}%)`,
    "CSS var": "--color: " + hex + ";",
    h: h || 0,
    s,
    l,
    alpha,
  }
}
export function colorSet(o: Options) {
  const base = chroma(String(o.color)),
    [h, s, l] = base.hsl(),
    rotate = (a: number) => chroma.hsl(((h || 0) + a + 360) % 360, s, l).hex(),
    blend = (end: string, i: number) =>
      chroma.mix(base, end, i / 6, "rgb").hex(),
    angles: Record<string, number[]> = {
      Complementary: [0, 180],
      Analogous: [-30, 0, 30],
      Triadic: [0, 120, 240],
      Split: [0, 150, 210],
      Tetradic: [0, 90, 180, 270],
    }
  const tints = [1, 2, 3, 4, 5].map((i) => blend("white", i)),
    shades = [1, 2, 3, 4, 5].map((i) => blend("black", i)),
    scale = [...tints].reverse().concat(base.hex(), shades)
  const harmony = angles[String(o.harmony)]?.map(rotate) ?? [
    shades[2],
    shades[0],
    base.hex(),
    tints[0],
    tints[2],
  ]
  const colors =
    o.mode === "Scale"
      ? scale
      : o.mode === "Palette generator"
        ? chroma.scale(harmony).mode("lch").colors(Number(o.count))
        : harmony
  return {
    values: colorValues(String(o.color)),
    tints,
    shades,
    colors,
    css:
      ":root {\n" +
      colors.map((v, i) => `  --color-${i + 1}: ${v};`).join("\n") +
      "\n}",
  }
}
export const runColors: Engine = (_, o) => {
  const r = colorSet(o)
  return {
    value: o.mode === "Convert" ? JSON.stringify(r.values, null, 2) : r.css,
    filename: o.mode === "Convert" ? "color.json" : "palette.css",
    mime: o.mode === "Convert" ? "application/json" : "text/css",
  }
}
