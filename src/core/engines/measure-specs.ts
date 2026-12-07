import { numeric, select, toggle, type Field, type Spec } from "../types"
const n = (
    k: string,
    l: string,
    v: number,
    min = 0.001,
    max = 1e7,
    step = 0.001,
  ) => numeric(k, l, min, max, step, v),
  t = (key: string, label: string, initial: string): Field => ({
    key,
    label,
    initial,
    type: "text",
  })
export const ratioNames = [
    "1.067: Minor second",
    "1.125: Major second",
    "1.2: Minor third",
    "1.25: Major third",
    "1.333: Perfect fourth",
    "1.414: Augmented fourth",
    "1.5: Perfect fifth",
    "1.618: Golden ratio",
  ],
  fonts = ["System sans", "System serif", "System mono", "Rounded"],
  fox = "The quick brown fox jumps over the lazy dog",
  standards = ["16:9", "4:3", "1:1", "3:2", "21:9", "9:16", "4:5", "16:10"]
const clamp = [
    n("min", "Min size", 18),
    n("max", "Max size", 32),
    n("from", "From viewport", 360),
    n("to", "To viewport", 1280),
    n("root", "Root font size", 16),
    n("preview", "Preview viewport", 800, 320, 1920, 1),
  ],
  dims = [
    n("width", "Width", 3000, 1, 1000000, 1),
    n("height", "Height", 2000, 1, 1000000, 1),
  ]
export const measureFields: Record<string, Field[]> = {
  "clamp-generator": clamp,
  "responsive-font-calculator": clamp,
  "viewport-calculator": [
    n("value", "Value", 5, -1e7),
    select("unit", "Unit", ["vw", "vh", "vmin", "vmax", "px"]),
    n("width", "Viewport width", 1440),
    n("height", "Viewport height", 900),
  ],
  "spacing-calculator": [
    n("root", "Root font size", 16, 1, 64, 1),
    n("px", "Pixels", 24, 0),
    select("scale", "Scale", ["Linear", "Geometric", "Tailwind"]),
    n("base", "Base unit", 8, 1, 64, 1),
    n("steps", "Steps", 10, 2, 24, 1),
    n("ratio", "Ratio", 1.5, 1.05, 3, 0.05),
    t("prefix", "Token prefix", "space"),
  ],
  "type-scale": [
    n("base", "Base size (px)", 16, 8, 40, 0.5),
    select("ratio", "Ratio", ratioNames, ratioNames[3]),
    n("steps", "Steps above base", 6, 1, 7, 1),
    toggle("fluid", "Fluid sizes (clamp)"),
    select("font", "Font", fonts),
    t("custom", "Installed font name (optional)", ""),
    t("sample", "Sample text", fox),
  ],
  "aspect-ratio": [
    n("rw", "Ratio width", 16, 0.01, 100000, 0.01),
    n("rh", "Ratio height", 9, 0.01, 100000, 0.01),
    n("width", "Width", 1920, 1, 1000000, 1),
  ],
  "resolution-calculator": [
    select(
      "mode",
      "Mode",
      ["Print size", "Screen resolution"],
      "Screen resolution",
    ),
    ...dims,
    n("diagonal", "Diagonal", 27),
    n("dpi", "Print resolution", 300),
  ],
}
export const measureSpecs: Spec[] = Object.entries(measureFields).map(
  ([id, fields]) => ({ id, input: "none", accept: "", fields }),
)
