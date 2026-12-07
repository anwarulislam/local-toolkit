import { select, numeric, type Spec, type Field } from "../types"
const quality = numeric("quality", "Quality (%)", 1, 100, 1, 75)
const format = select("format", "Output format", [
  "WebP",
  "JPEG",
  "PNG",
  "AVIF",
  "Same",
])
export const presets: Record<string, [string, string]> = {
  "jpg-to-png": ["jpeg", "png"],
  "png-to-jpg": ["png", "jpeg"],
  "jpg-to-webp": ["jpeg", "webp"],
  "png-to-webp": ["png", "webp"],
  "webp-to-jpg": ["webp", "jpeg"],
  "webp-to-png": ["webp", "png"],
  "avif-to-jpg": ["avif", "jpeg"],
  "avif-to-png": ["avif", "png"],
  "bmp-to-png": ["bmp", "png"],
  "gif-to-png": ["gif", "png"],
}
function img(
  id: string,
  fields: Field[],
  note = "Re-encoding creates a new, still image. JPEG uses a white background for transparency.",
): Spec {
  return {
    id,
    fields,
    note,
    input: "file",
    accept: ".jpg,.jpeg,.png,.webp,.avif,.gif,.bmp",
    browser: true,
  }
}
export const imageSpecs = [
  img("image-compress", [
    format,
    quality,
    select("limit", "Maximum dimension", [
      "Original",
      "4096",
      "2560",
      "1920",
      "1280",
      "800",
    ]),
  ]),
  img("image-convert", [format, quality]),
  img("image-optimizer", [quality]),
  {
    ...img("image-resize", [
      select("mode", "Sizing", ["Fit inside", "Pixels", "Percentage"]),
      numeric("width", "Width (px)", 1, 8192, 1, 1280),
      numeric("height", "Height (px)", 1, 8192, 1, 1280),
      numeric("percent", "Scale (%)", 1, 400, 1, 50),
      format,
      quality,
    ]),
    sections: [
      { title: "Size", keys: ["mode", "width", "height", "percent"] },
      { title: "Output", keys: ["format", "quality"] },
    ],
  },
  img("image-rotate", [
    select("angle", "Clockwise rotation", ["90", "180", "270", "0"]),
    select("flip", "Flip", ["None", "Horizontal", "Vertical"]),
    format,
    quality,
  ]),
  img("image-flip", [
    select("flip", "Flip", ["Horizontal", "Vertical"]),
    format,
    quality,
  ]),
  img("image-dimensions", [], "Inspect the dimensions of the decoded image."),
  ...Object.entries(presets).map(([id, [, to]]) => ({
    ...img(id, to === "png" ? [] : [quality]),
    accept: presets[id][0] === "jpeg" ? ".jpeg,.jpg" : "." + presets[id][0],
  })),
]
