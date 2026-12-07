import { numeric, type Spec } from "../types"
export const pdfReaderSpecs: Spec[] = [
  "pdf-viewer",
  "pdf-screenshot",
  "pdf-presentation",
].map((id) => ({
  id,
  input: "file",
  accept: ".pdf,application/pdf",
  browser: true,
  fields: [
    numeric("page", "Page", 1, 1000000, 1, 1),
    numeric("scale", "Scale (%)", 10, 500, 1, 125),
    ...(id === "pdf-screenshot"
      ? [
          numeric("left", "Left (%)", 0, 99.99, 0.01, 0),
          numeric("top", "Top (%)", 0, 99.99, 0.01, 0),
          numeric("width", "Width (%)", 0.01, 100, 0.01, 100),
          numeric("height", "Height (%)", 0.01, 100, 0.01, 100),
        ]
      : []),
  ],
}))
