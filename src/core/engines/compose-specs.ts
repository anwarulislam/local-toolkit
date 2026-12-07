import { select, numeric, toggle, type Spec, type Field } from "../types"
export const combineIds = [
  "image-combine",
  "screenshot-stitch-horizontal",
  "screenshot-stitch-vertical",
]
export const composerIds = [
  ...combineIds,
  "contact-sheet",
  "sprite-sheet-generator",
  "image-split",
]
export const compositions: Record<string, [string, string]> =
  Object.fromEntries(
    composerIds.map((id) => [
      id,
      id === "image-split"
        ? [
            "Drop an image to split",
            "Cut a panorama into carousel tiles or divide an image into a grid.",
          ]
        : id === "contact-sheet"
          ? [
              "Drop images",
              "Build a captioned grid for proofs, catalogs and visual overviews.",
            ]
          : id === "sprite-sheet-generator"
            ? ["Drop icons or frames", "File names become CSS class names."]
            : [
                "Drop images to combine",
                "Stitch screenshots side by side or stack photos into one tall image.",
              ],
    ]),
  )
const str = (key: string, label: string, initial: string): Field => ({
  key,
  label,
  type: "text",
  initial,
})
export const composeSpecs: Spec[] = composerIds.map((id) => {
  const split = id === "image-split",
    contact = id === "contact-sheet",
    sprite = id === "sprite-sheet-generator"
  return {
    id,
    input: split ? "file" : "files",
    accept: ".png,.jpg,.jpeg,.webp,.avif,.gif,.bmp",
    browser: true,
    fields: [
      select("action", "Action", ["Export", "Preview"]),
      ...(split
        ? [
            numeric("cols", "Columns", 1, 20, 1, 3),
            numeric("rows", "Rows", 1, 20, 1, 1),
          ]
        : contact
          ? [
              numeric("cols", "Columns", 1, 20, 1, 4),
              numeric("cell", "Cell size", 120, 1000, 20, 360),
              numeric("gap", "Spacing", 0, 120, 1, 24),
              toggle("labels", "Show file names", true),
              str("title", "Title (optional)", ""),
              str("bg", "Background", "#f4f0e8"),
            ]
          : sprite
            ? [
                select("layout", "Layout", ["Uniform grid", "Packed rows"]),
                numeric("cols", "Columns (0 = auto)", 0, 100, 1, 0),
                numeric("gap", "Padding", 0, 32, 1, 2),
                str("prefix", "Class prefix", "sprite"),
              ]
            : [
                select(
                  "layout",
                  "Layout",
                  ["Side by side", "Stacked"],
                  id.endsWith("vertical") ? "Stacked" : "Side by side",
                ),
                toggle("match", "Match image dimensions", true),
                select(
                  "align",
                  "Align",
                  ["Top", "Center", "Bottom", "Left", "Right"],
                  "Center",
                ),
                numeric("gap", "Gap", 0, 200, 1, 0),
                toggle("transparent", "Transparent background"),
                str("bg", "Background", "#ffffff"),
              ]),
      ...(!sprite
        ? [
            select(
              "format",
              "Output",
              contact ? ["JPEG", "PNG", "WebP"] : ["PNG", "JPEG", "WebP"],
            ),
            ...(split ? [numeric("quality", "Quality", 40, 100, 1, 92)] : []),
          ]
        : []),
    ],
  }
})
