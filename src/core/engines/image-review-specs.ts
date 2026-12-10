import { numeric, type Spec } from "../types"
export const imageReviewSpecs: Spec[] = [
  ...["image-redact", "image-pixelate"].map((id): Spec => ({
    id,
    input: "file",
    accept: "image/*",
    browser: true,
    fields: [
      { key: "areas", label: "Areas (JSON)", type: "text", initial: "[]" },
    ],
  })),
  {
    id: "image-viewer",
    input: "files",
    browser: true,
    accept: "image/*",
    fields: [numeric("image", "Image", 1, 100, 1, 1)],
  },
  {
    id: "image-compare",
    input: "files",
    browser: true,
    accept: "image/*",
    fields: [],
  },
]
