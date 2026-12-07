import { numeric, select, toggle, type Spec } from "../types"
export const renderFormats = ["PNG (lossless)", "JPEG (smaller)", "WebP"]
export const isRasterPdf = (id: string) =>
  ["pdf-to-images", "pdf-to-jpg", "pdf-to-png", "pdf-to-webp"].includes(id)
export const pdfRenderSpecs: Spec[] = [
  "pdf-to-images",
  "pdf-to-jpg",
  "pdf-to-png",
  "pdf-to-webp",
  "pdf-to-text",
  "pdf-word-counter",
  "pdf-to-html",
].map((id) => ({
  id,
  input: "file",
  accept: ".pdf,application/pdf",
  browser: true,
  fields: isRasterPdf(id)
    ? [
        select(
          "format",
          "Format",
          renderFormats,
          renderFormats[id === "pdf-to-jpg" ? 1 : id === "pdf-to-webp" ? 2 : 0],
        ),
        select(
          "resolution",
          "Resolution",
          ["72 DPI", "150 DPI", "200 DPI", "300 DPI"],
          "150 DPI",
        ),
        numeric("quality", "Quality", 30, 100, 1, 90),
        { type: "text", key: "pages", label: "Pages", initial: "" },
      ]
    : id === "pdf-to-text"
      ? [toggle("breaks", "Mark page breaks", true)]
      : [],
}))
