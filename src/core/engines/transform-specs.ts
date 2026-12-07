import { numeric, select, toggle, type Spec } from "../types"
export const ratios = [
  "Original",
  "1:1",
  "4:5",
  "4:3",
  "3:2",
  "16:9",
  "9:16",
  "2:3",
  "21:9",
  "Circle",
]
export const anchors = ["Center", "Top", "Bottom", "Left", "Right"]
export const transformIds = [
  "image-transform",
  "batch-rotate",
  "batch-crop",
  "image-border",
  "rounded-corners",
  "circle-crop",
]
export const transformSpecs: Spec[] = transformIds.map((id) => {
  const border = id === "image-border"
  return {
    id,
    input: "files",
    browser: true,
    accept: ".png,.jpg,.jpeg,.webp,.avif,.gif,.bmp",
    fields: [
      select("angle", "Rotation", ["0", "90", "180", "270"]),
      toggle("flipX", "Flip horizontally"),
      toggle("flipY", "Flip vertically"),
      select(
        "crop",
        "Crop",
        ratios,
        id === "circle-crop"
          ? "Circle"
          : id === "batch-crop"
            ? "1:1"
            : "Original",
      ),
      select("anchor", "Keep", anchors),
      numeric(
        "radius",
        "Rounded corners",
        0,
        50,
        1,
        border ? 3 : id === "rounded-corners" ? 8 : 0,
      ),
      numeric("border", "Border", 0, 10, 0.5, border ? 1.5 : 0),
      {
        type: "text",
        key: "borderColor",
        label: "Border color",
        initial: "#111111",
      },
      numeric("padding", "Padding", 0, 40, 1, border ? 8 : 0),
      numeric("shadow", "Shadow", 0, 12, 1, border ? 4 : 0),
      toggle("transparent", "Transparent background", !border),
      {
        type: "text",
        key: "backgroundColor",
        label: "Background color",
        initial: "#f4f0e8",
      },
      select("format", "Export", ["PNG", "JPG", "WebP"]),
      numeric("quality", "Quality", 1, 100, 1, 90),
    ],
  }
})
