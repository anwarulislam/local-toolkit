import { numeric, select, type Spec } from "../types"
export const pdfReviewSpecs: Spec[] = [
  {
    id: "pdf-compress",
    input: "file",
    accept: ".pdf",
    browser: true,
    fields: [
      select("method", "Compression", [
        "Optimize structure",
        "Reduce to images",
      ]),
      numeric("dpi", "Resolution (DPI)", 72, 300, 1, 150),
      numeric("quality", "JPEG quality (%)", 10, 100, 1, 75),
    ],
  },
  {
    id: "pdf-images",
    input: "file",
    accept: ".pdf",
    browser: true,
    fields: [],
  },
  {
    id: "pdf-compare",
    input: "files",
    accept: ".pdf",
    browser: true,
    fields: [numeric("page", "Page", 1, 10000, 1, 1)],
  },
]
