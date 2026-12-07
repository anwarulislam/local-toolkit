import { numeric, select, toggle, type Spec, type Field } from "../types"
export const layoutIds = [
  "pdf-n-up",
  "pdf-booklet",
  "pdf-crop",
  "pdf-resize",
  "pdf-margins",
]
export const sides = ["top", "right", "bottom", "left"] as const
export const layoutTips: Record<string, string> = {
  "pdf-crop":
    "Cropping changes the visible area. Hidden content remains in the PDF.",
  "pdf-n-up":
    "Pages are placed as artwork on new sheets. Links and form fields are omitted.",
  "pdf-booklet":
    "Print double-sided, flipping on the short edge, then fold the stack in half. Blank pages complete each group of four. Pages are placed as artwork without links and form fields.",
  "pdf-resize":
    "Each page is scaled to fit the new paper and centered. Links and form fields move with the content.",
}
export const pdfLayoutSpecs: Spec[] = layoutIds.map((id) => {
  const n = id === "pdf-n-up",
    book = id === "pdf-booklet",
    resize = id === "pdf-resize",
    crop = id === "pdf-crop"
  const pages: Field = {
    type: "text",
    key: "pages",
    label: "Pages",
    initial: "all",
  }
  const mm = (k: string, l: string, v: number, max = 50) =>
    numeric(k, l + " (mm)", 0, max, 0.5, v)
  const fields: Field[] =
    n || book || resize
      ? [
          ...(n
            ? [
                select("per", "Pages per sheet", [
                  "2",
                  "4",
                  "6",
                  "8",
                  "9",
                  "16",
                ]),
              ]
            : []),
          select(
            "paper",
            "Paper",
            [
              ...(resize ? [] : ["Same as pages"]),
              "A3",
              "A4",
              "A5",
              "Letter",
              "Legal",
              "Tabloid",
            ],
            book ? "Same as pages" : "A4",
          ),
          ...(!book
            ? [
                select("orientation", "Orientation", [
                  "Auto",
                  "Portrait",
                  "Landscape",
                ]),
              ]
            : []),
          mm("margin", "Margin", n ? 6 : 0),
          ...(book
            ? [mm("gap", "Gutter", 0)]
            : n
              ? [
                  mm("gap", "Gap", 4),
                  select("order", "Order", ["Across ⟶", "Down ↓"]),
                  pages,
                  toggle("border", "Draw a thin border around each page"),
                ]
              : [pages]),
        ]
      : [
          ...sides.map((s) =>
            mm(s, s[0].toUpperCase() + s.slice(1), crop ? 10 : 15, 500),
          ),
          ...(crop
            ? []
            : [
                select("mode", "Page margins", [
                  "Enlarge pages",
                  "Keep size, shrink content",
                ]),
              ]),
          pages,
        ]
  return { id, input: "file", accept: ".pdf,application/pdf", fields }
})
