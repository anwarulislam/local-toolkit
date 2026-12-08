import { numeric, select, toggle, type Spec } from "../types"
export const photoIds = [
  "photo-editor",
  "image-crop",
  "image-filters",
  "add-text-to-image",
]
export const photoRatios = [
  "Free",
  "Original",
  "1:1",
  "4:3",
  "3:2",
  "16:9",
  "4:5",
  "9:16",
]
export const looks = {
  Original: "none",
  Cinematic: "contrast(1.16) saturate(.83) sepia(.13)",
  Warm: "sepia(.32) saturate(1.24)",
  Cool: "hue-rotate(17deg) saturate(.9)",
  Vintage: "sepia(.55) contrast(.85)",
  Noir: "grayscale(1) contrast(1.5)",
  Fade: "contrast(.74) brightness(1.1)",
  Dramatic: "contrast(1.45) saturate(1.28)",
  Mono: "grayscale(1)",
  Sepia: "sepia(1)",
  Film: "contrast(1.2) sepia(.2) saturate(.78)",
  Matte: "contrast(.82) saturate(.78)",
}
export const adjustments = [
  "Exposure",
  "Brightness",
  "Contrast",
  "Highlights",
  "Shadows",
  "Saturation",
  "Vibrance",
  "Temperature",
  "Tint",
  "Sharpness",
  "Blur",
  "Vignette",
  "Grain",
] as const
export const photoSpecs: Spec[] = photoIds.map((id) => ({
  id,
  input: "file",
  browser: true,
  accept: "image/*,.heic,.avif",
  fields: [
    select("ratio", "Aspect ratio", photoRatios),
    ...["x", "y", "width", "height"].map((key) =>
      numeric(key, key + " (px)", 0, 16384, 1, 0),
    ),
    select("rotation", "Clockwise rotation", ["0", "90", "180", "270"]),
    toggle("flipX", "Flip horizontal"),
    toggle("flipY", "Flip vertical"),
    numeric("straighten", "Straighten", -45, 45, 1, 0),
    numeric("vertical", "Vertical", -100, 100, 1, 0),
    numeric("horizontal", "Horizontal", -100, 100, 1, 0),
    select("filter", "Filter", Object.keys(looks)),
    ...adjustments.map((label) =>
      numeric(
        label.toLowerCase(),
        label,
        ["Sharpness", "Blur", "Vignette", "Grain"].includes(label) ? 0 : -100,
        100,
        1,
        0,
      ),
    ),
    {
      type: "text",
      key: "text",
      label: "Text",
      initial: id === "add-text-to-image" ? "Your text" : "",
    },
    select("format", "Format", ["PNG", "JPEG", "WebP", "AVIF"]),
    numeric("quality", "Quality", 1, 100, 1, 92),
  ],
}))
