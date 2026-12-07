import { numeric, select, toggle, type Field, type Spec } from "../types"
const n = (k: string, l: string, min: number, max: number, v: number) =>
    numeric(k, l, min, max, 1, v),
  txt = (key: string, label: string, initial: string): Field => ({
    key,
    label,
    initial,
    type: "text",
  })
export const styleOptions: Record<string, Field[]> = {
  "text-shadow-generator": [
    txt("label", "Preview text", "Local Toolkit"),
    n("x", "Offset X", -40, 40, 6),
    n("y", "Offset Y", -40, 40, 6),
    n("blur", "Blur", 0, 40, 0),
    txt("shadowColor", "Shadow color", "#111111"),
    n("alpha", "Shadow opacity", 0, 100, 100),
    txt("textColor", "Text color", "#FFD84D"),
    n("font", "Font size", 16, 160, 96),
    n("layers", "Layers (3D)", 1, 12, 1),
  ],
  "glassmorphism-generator": [
    n("blur", "Blur", 0, 40, 14),
    txt("tintColor", "Tint", "#ffffff"),
    n("alpha", "Transparency", 0, 100, 22),
    n("saturation", "Saturation", 100, 200, 160),
    n("borderAlpha", "Border opacity", 0, 100, 35),
    n("radius", "Radius", 0, 48, 20),
  ],
  "neumorphism-generator": [
    txt("surfaceColor", "Surface color", "#e0e5ec"),
    select("shape", "Shape", ["Flat", "Concave", "Convex", "Pressed"]),
    n("distance", "Distance", 2, 40, 14),
    n("blur", "Blur", 0, 80, 28),
    n("intensity", "Intensity", 5, 60, 18),
    n("radius", "Radius", 0, 100, 32),
  ],
  "neo-brutalism-generator": [
    txt("bgColor", "Background", "#FFD84D"),
    txt("inkColor", "Border & shadow", "#111111"),
    n("border", "Border width", 1, 6, 2),
    n("offset", "Shadow offset", 0, 16, 6),
    n("radius", "Radius", 0, 24, 8),
    toggle("tactile", "Tactile hover/press", true),
  ],
  "css-button-generator": [
    txt("label", "Label", "Get started"),
    txt("bgColor", "Background", "#4D6FFF"),
    txt("textColor", "Text", "#ffffff"),
    n("x", "Padding X", 4, 48, 22),
    n("y", "Padding Y", 2, 28, 12),
    n("radius", "Radius", 0, 40, 10),
    n("font", "Font size", 11, 28, 16),
    select(
      "weight",
      "Weight",
      ["400", "500", "600", "700", "800", "900"],
      "700",
    ),
    select("style", "Style", ["Solid", "Outline", "Neo-brutal", "Soft shadow"]),
  ],
  "css-blob-generator": [
    n("seed", "Shape", 1, 999, 42),
    n("randomness", "Randomness", 0, 100, 60),
    txt("fillColor", "Fill", "#B8F34A"),
    toggle("outline", "Ink outline", true),
  ],
  "css-noise-generator": [
    txt("baseColor", "Base color", "#4D6FFF"),
    n("grain", "Grain size", 20, 200, 80),
    n("detail", "Detail", 1, 6, 3),
    n("strength", "Strength", 5, 100, 45),
  ],
}
export const styleSpecs: Spec[] = Object.entries(styleOptions).map(
  ([id, fields]) => ({ id, input: "none", accept: "", fields }),
)
