import { PDFDocument } from "pdf-lib"
import { zipSync } from "fflate"
import { openPdf, type PdfDoc } from "./pdf-render"
import { drawPdfPage, capturePage } from "./pdf-reader"
import { processPdf } from "./pdf-protection"
import { difference } from "./image-review"
import { checkSize } from "./photo-geometry"
import type { Engine, Result } from "../types"
export async function comparePage(
  a: PdfDoc,
  b: PdfDoc,
  page: number,
  signal?: AbortSignal,
) {
  const images: HTMLCanvasElement[] = []
  try {
    for (const doc of [a, b]) {
      const c =
        page <= doc.numPages
          ? await drawPdfPage(doc, page, 1, signal)
          : document.createElement("canvas")
      if (page > doc.numPages) c.width = c.height = 1
      images.push(c)
    }
    const w = Math.max(...images.map((c) => c.width)),
      h = Math.max(...images.map((c) => c.height))
    checkSize(w, h)
    const canvas = document.createElement("canvas")
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext("2d")!
    const [p, q] = images.map((c) => {
      ctx.clearRect(0, 0, w, h)
      ctx.drawImage(c, 0, 0)
      return ctx.getImageData(0, 0, w, h)
    })
    const changed = difference(p, q)
    ctx.putImageData(p, 0, 0)
    const blob = await capturePage(canvas)
    canvas.width = canvas.height = 0
    return { blob, changed }
  } finally {
    for (const c of images) c.width = c.height = 0
  }
}
type RawImage = {
  width: number
  height: number
  kind: number
  data: Uint8Array
  bitmap?: ImageBitmap
}
async function extractImages(doc: PdfDoc, signal?: AbortSignal) {
  const entries: Record<string, Uint8Array> = Object.create(null),
    seen = new Set<string>()
  const moduleUrl = "/vendor/pdfjs/pdf.min.mjs",
    { OPS } = (await import(
      /* webpackIgnore: true */ moduleUrl
    )) as typeof import("pdfjs-dist")
  let count = 0,
    bytes = 0
  for (let i = 1; i <= doc.numPages; i++) {
    signal?.throwIfAborted()
    const p = await doc.getPage(i)
    try {
      const list = await p.getOperatorList()
      for (let j = 0; j < list.fnArray.length; j++) {
        const op = list.fnArray[j]
        if (
          ![
            OPS.paintImageXObject,
            OPS.paintImageXObjectRepeat,
            OPS.paintInlineImageXObject,
          ].includes(op)
        )
          continue
        const obj = list.argsArray[j][0],
          key =
            typeof obj === "string"
              ? obj.startsWith("g_")
                ? obj
                : i + "_" + obj
              : i + "_" + j
        if (seen.has(key)) continue
        seen.add(key)
        const im: RawImage =
          typeof obj !== "string"
            ? obj
            : await new Promise((resolve) =>
                (obj.startsWith("g_") ? p.commonObjs : p.objs).get(
                  obj,
                  resolve,
                ),
              )
        if (!im) continue
        checkSize(im.width, im.height)
        const c = document.createElement("canvas")
        c.width = im.width
        c.height = im.height
        const ctx = c.getContext("2d")!
        if (im.bitmap) ctx.drawImage(im.bitmap, 0, 0)
        else {
          const out = ctx.createImageData(im.width, im.height)
          if (im.kind === 3) out.data.set(im.data)
          else
            for (let k = 0; k < im.width * im.height; k++) {
              const gray =
                im.kind === 1
                  ? ((im.data[
                      Math.floor(k / im.width) * Math.ceil(im.width / 8) +
                        Math.floor((k % im.width) / 8)
                    ] >>
                      (7 - ((k % im.width) % 8))) &
                      1) *
                    255
                  : 0
              for (let n = 0; n < 3; n++)
                out.data[k * 4 + n] = im.kind === 2 ? im.data[k * 3 + n] : gray
              out.data[k * 4 + 3] = 255
            }
          ctx.putImageData(out, 0, 0)
        }
        const blob = await capturePage(c)
        bytes += blob.size
        if (bytes > 128 * 1024 * 1024)
          throw new Error("Extracted images exceed 128 MiB.")
        entries["page-" + i + "-image-" + ++count + ".png"] = new Uint8Array(
          await blob.arrayBuffer(),
        )
        c.width = c.height = 0
      }
    } finally {
      p.cleanup()
    }
  }
  return {
    value: new Blob([Uint8Array.from(zipSync(entries, { level: 0 }))], {
      type: "application/zip",
    }),
    mime: "application/zip",
    filename: "pdf-images.zip",
    metrics: { Images: count },
  }
}
export const runPdfReview: Engine = async (
  input,
  o,
  id,
  context,
): Promise<Result> => {
  if (id === "pdf-compare") {
    const files = input as Blob[]
    if (files.length !== 2) throw new Error("Choose exactly two PDFs.")
    const a = await openPdf(files[0])
    try {
      const b = await openPdf(files[1])
      try {
        if (Number(o.page) > Math.max(a.numPages, b.numPages))
          throw new Error("Page is outside both documents.")
        const r = await comparePage(a, b, Number(o.page), context?.signal)
        return {
          value: r.blob,
          mime: "image/png",
          filename: "difference.png",
          metrics: { "Changed pixels": r.changed.toFixed(2) + "%" },
        }
      } finally {
        await b.loadingTask.destroy()
      }
    } finally {
      await a.loadingTask.destroy()
    }
  }
  const file = input as File
  let value: Blob
  if (id === "pdf-compress" && o.method === "Optimize structure")
    value = await processPdf(
      file,
      [
        "--object-streams=generate",
        "--recompress-flate",
        "--compression-level=9",
        "--remove-unreferenced-resources=yes",
        "/input.pdf",
        "/output.pdf",
      ],
      context?.signal,
    )
  else {
    const doc = await openPdf(file, context?.signal)
    try {
      if (id === "pdf-images") return await extractImages(doc, context?.signal)
      const pdf = await PDFDocument.create()
      for (let n = 1; n <= doc.numPages; n++) {
        const scale = Number(o.dpi) / 72,
          c = await drawPdfPage(doc, n, scale, context?.signal)
        try {
          const jpeg = await new Promise<Blob>((yes, no) =>
              c.toBlob(
                (v) => (v ? yes(v) : no(new Error("JPEG encoding failed."))),
                "image/jpeg",
                Number(o.quality) / 100,
              ),
            ),
            im = await pdf.embedJpg(await jpeg.arrayBuffer()),
            width = c.width / scale,
            height = c.height / scale
          pdf
            .addPage([width, height])
            .drawImage(im, { x: 0, y: 0, width, height })
        } finally {
          c.width = c.height = 0
        }
      }
      value = new Blob([Uint8Array.from(await pdf.save())], {
        type: "application/pdf",
      })
    } finally {
      await doc.loadingTask.destroy()
    }
  }
  if (value.size >= file.size) value = file
  return {
    value,
    mime: "application/pdf",
    filename: "compressed.pdf",
    metrics: { "Input bytes": file.size, "Output bytes": value.size },
  }
}
