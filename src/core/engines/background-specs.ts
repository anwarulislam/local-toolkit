import { select, numeric, type Spec } from "../types"
export const bgModes = [
  "Solid",
  "Linear gradient",
  "Radial gradient",
  "Mesh gradient",
  "Noise / grain",
  "Dots",
  "Grid",
  "Stripes",
  "Diagonal lines",
  "Checkerboard",
  "Waves",
  "Zigzag",
  "Triangles",
  "Circles",
]
export const bgPalettes = [
  ["#4D6FFF", "#FFD84D", "#FF6B5E", "#111111"],
  ["#F4F0E8", "#111111", "#FF6B5E", "#4D6FFF"],
  ["#0F172A", "#22D3EE", "#A78BFA", "#F472B6"],
  ["#FDE68A", "#F97316", "#DC2626", "#7C2D12"],
  ["#ECFCCB", "#84CC16", "#14532D", "#FDE047"],
  ["#FCE7F3", "#F472B6", "#8B5CF6", "#1E1B4B"],
]
export const dimensions: Record<string, [number, number]> = {
  "Desktop 1920×1080": [1920, 1080],
  "4K 3840×2160": [3840, 2160],
  "Phone 1170×2532": [1170, 2532],
  "Square 1080×1080": [1080, 1080],
  "Tile 512×512": [512, 512],
  "Banner 1500×500": [1500, 500],
}
export const bgIds = [
  "background-generator",
  "mesh-gradient-generator",
  "pattern-generator",
  "noise-texture-generator",
  "css-pattern-generator",
]
export const backgroundSpecs: Spec[] = bgIds.map((id, i) => ({
  id,
  input: "none",
  accept: "",
  browser: true,
  fields: [
    select("mode", "Type", bgModes, bgModes[[3, 3, 5, 4, 7][i]]),
    numeric("scale", "Scale", 8, 200, 1, 48),
    numeric("weight", "Weight", 5, 100, 1, 30),
    numeric("angle", "Angle", 0, 360, 1, 135),
    {
      type: "text",
      key: "colors",
      label: "Colors",
      initial: bgPalettes[0].join(","),
    },
    numeric("width", "Width", 16, 8000, 1, 1920),
    numeric("height", "Height", 16, 8000, 1, 1080),
    numeric("seed", "Seed", 0, 2147483647, 1, 42),
    select("format", "Export", ["PNG", "JPG"]),
  ],
}))
