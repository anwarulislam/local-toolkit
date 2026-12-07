import { drawPdfPage } from "./pdf-reader"
import type { PdfDoc } from "./pdf-render"
import { mm } from "./pdf-layout-box"
export async function whiteMargins(
  doc: PdfDoc,
  page = 1,
  signal?: AbortSignal,
) {
  const p = await doc.getPage(page),
    view = p.getViewport({ scale: 1 }),
    scale = Math.min(1, 900 / Math.max(view.width, view.height)),
    c = await drawPdfPage(doc, page, scale, signal)
  try {
    const ctx = c.getContext("2d")
    if (!ctx) throw new Error("Canvas is unavailable.")
    const { data } = ctx.getImageData(0, 0, c.width, c.height)
    let l = c.width,
      r = -1,
      t = c.height,
      b = -1
    for (let y = 0; y < c.height; y++)
      for (let x = 0; x < c.width; x++) {
        const i = (y * c.width + x) * 4
        if (
          data[i + 3] > 12 &&
          Math.min(data[i], data[i + 1], data[i + 2]) < 240
        ) {
          l = Math.min(l, x)
          r = Math.max(r, x)
          t = Math.min(t, y)
          b = Math.max(b, y)
        }
      }
    if (r < 0)
      throw new Error(
        "No visible content was found on the first selected page.",
      )
    const result = [t, c.width - 1 - r, c.height - 1 - b, l].map((n) =>
      Math.min(500, Math.max(0, Math.round((n / scale / mm - 2.5) * 2) / 2)),
    )
    return {
      top: result[0],
      right: result[1],
      bottom: result[2],
      left: result[3],
    }
  } finally {
    c.width = c.height = 0
  }
}
