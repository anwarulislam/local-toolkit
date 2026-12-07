import type { Spec } from "../types"
export const qrScanSpecs: Spec[] = [
  {
    id: "qr-scanner",
    input: "files",
    accept: "image/png,image/jpeg,image/webp,image/bmp,image/gif,image/avif",
    fields: [],
    browser: true,
  },
]
