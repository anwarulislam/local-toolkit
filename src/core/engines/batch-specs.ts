import { numeric, select, type Spec } from "../types"

export const batchLimit = 96 * 1024 * 1024
export function checkBatchSize(files: Blob[]) {
  if (files.length > 100 || files.reduce((n, f) => n + f.size, 0) > batchLimit)
    throw new Error("Choose at most 100 files totaling up to 96 MiB.")
}
function batch(
  id: string,
  format: string,
  resize: string,
  suffix: string,
  quality: number,
): Spec {
  return {
    id,
    input: "files",
    browser: true,
    accept: ".png,.jpg,.jpeg,.webp,.avif,.gif,.bmp",
    note: "Exports still images. Same keeps PNG, JPEG, WebP or AVIF when the browser can encode it. GIF and BMP become PNG.",
    fields: [
      select(
        "format",
        "Output format",
        ["Same", "PNG", "JPEG", "WebP", "AVIF"],
        format,
      ),
      numeric("quality", "Quality (%)", 1, 100, 1, quality),
      {
        key: "backgroundColor",
        label: "JPEG background",
        type: "text",
        initial: "#ffffff",
      },
      select(
        "resize",
        "Resize mode",
        ["None", "Max size", "Percent", "Exact"],
        resize,
      ),
      numeric("longest", "Longest side (px)", 1, 16384, 1, 1920),
      numeric("percent", "Scale (%)", 1, 400, 1, 50),
      numeric("width", "Width (px)", 1, 16384, 1, 1280),
      numeric("height", "Height (px)", 1, 16384, 1, 720),
      {
        key: "suffix",
        label: "Filename suffix",
        type: "text",
        initial: suffix,
      },
    ],
    sections: [
      { title: "Output", keys: ["format", "quality", "backgroundColor"] },
      {
        title: "Resize",
        keys: ["resize", "longest", "percent", "width", "height"],
      },
      { title: "File names", keys: ["suffix"] },
    ],
  }
}
export const batchSpecs = [
  batch("batch-images", "Same", "Max size", "-resized", 85),
  batch("batch-compress", "WebP", "None", "-compressed", 72),
  batch("batch-convert", "PNG", "None", "-converted", 85),
  batch("batch-resize", "Same", "Max size", "-resized", 85),
]
