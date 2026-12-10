import { select, numeric, type Spec } from "../types"
export const visionModes = [
  "Typical vision",
  "Deuteranopia",
  "Protanopia",
  "Tritanopia",
  "Achromatopsia",
]
export const visionPalette = "#ff6b5e #5ce1a3 #4d6fff #ffd84d #111111 #e35bff"
export const visionIds = ["image-color-blindness", "color-blindness-simulator"]
export const imageColorSpecs: Spec[] = [
  ...["image-palette", "color-extractor"].map((id): Spec => ({
    id,
    input: "file",
    browser: true,
    accept: "image/*",
    fields: [
      numeric("colors", "Colors", 2, 16, 1, id === "image-palette" ? 6 : 8),
      select("format", "Format", ["HEX", "RGB", "HSL"]),
    ],
  })),
  ...visionIds.map((id): Spec => ({
    id,
    input: "optional-file",
    browser: true,
    accept: "image/*",
    fields: [
      {
        key: "palette",
        label: "Palette (hex colors)",
        type: "text",
        initial: visionPalette,
      },
      select("mode", "Simulation", visionModes, "Deuteranopia"),
    ],
  })),
]
