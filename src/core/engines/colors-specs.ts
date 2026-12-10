import { select, numeric, type Spec } from "../types"
export const harmonies = [
  "Complementary",
  "Analogous",
  "Triadic",
  "Split",
  "Tetradic",
  "Mono",
]
export const colorModes = ["Convert", "Harmonies", "Scale", "Palette generator"]
export const colorSpecs: Spec[] = ["color-tools", "palette-generator"].map(
  (id) => ({
    id,
    input: "none",
    accept: "",
    fields: [
      { key: "color", label: "Color value", type: "text", initial: "#7b9cff" },
      select(
        "mode",
        "Mode",
        colorModes,
        id === "color-tools" ? "Convert" : "Palette generator",
      ),
      select("harmony", "Harmony", harmonies),
      numeric("count", "Palette size", 2, 16, 1, 5),
    ],
  }),
)
