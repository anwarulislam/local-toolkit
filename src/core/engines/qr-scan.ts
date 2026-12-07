import jsQR from "jsqr"
import type { Engine } from "../types"
export function readQrFrame(data: ImageData) {
  return (
    jsQR(data.data, data.width, data.height, {
      inversionAttempts: "attemptBoth",
    })?.data ?? null
  )
}
export function describeCode(text: string) {
  if (/^https?:\/\//i.test(text)) return "Web link"
  if (text.startsWith("WIFI:")) {
    const ssid = /[;:]S:((?:\\.|[^;])*)/.exec(text)?.[1].replace(/\\(.)/g, "$1")
    return ssid ? "Wi-Fi network “" + ssid + "”" : "Wi-Fi network"
  }
  if (/^BEGIN:VCARD/i.test(text)) return "Contact card"
  if (/^mailto:/i.test(text)) return "Email"
  if (/^SMSTO:/i.test(text)) return "SMS"
  if (/^tel:/i.test(text)) return "Phone number"
  if (/^geo:/i.test(text)) return "Location"
  return "Text"
}
export type Scanned = {
  source: string
  text?: string
  kind?: string
  error?: string
}
export const runQrScan: Engine = async (input, _, __, context) => {
  const files = input as File[]
  if (files.length > 100) throw new Error("Scan up to 100 images at once.")
  const rows: Scanned[] = []
  for (const [i, file] of files.entries()) {
    context?.signal?.throwIfAborted()
    const source = file.name || "Image " + (i + 1)
    try {
      if (file.size > 32 * 1024 * 1024)
        throw new Error("This image exceeds 32 MiB.")
      const im = await createImageBitmap(file)
      try {
        let result: string | null = null
        for (const max of new Set(
          [1500, 480, 192, 3000].map((n) =>
            Math.min(n, Math.max(im.width, im.height)),
          ),
        )) {
          const scale = Math.min(1, max / Math.max(im.width, im.height)),
            w = Math.max(1, Math.round(scale * im.width)),
            h = Math.max(1, Math.round(scale * im.height)),
            cv = new OffscreenCanvas(w, h),
            c = cv.getContext("2d", { willReadFrequently: true })
          if (!c) throw new Error("Canvas unavailable.")
          c.imageSmoothingQuality = "high"
          c.fillStyle = "#fff"
          c.fillRect(0, 0, w, h)
          c.drawImage(im, 0, 0, w, h)
          result = readQrFrame(c.getImageData(0, 0, w, h))
          if (result) break
        }
        if (!result)
          throw new Error(
            "No QR code found in " +
              source +
              ". Try a sharper or larger image.",
          )
        rows.push({ source, text: result, kind: describeCode(result) })
      } finally {
        im.close()
      }
    } catch (e) {
      rows.push({
        source,
        error: e instanceof Error ? e.message : "Unable to scan this image.",
      })
    }
  }
  return {
    value: JSON.stringify(rows, null, 2),
    filename: "scanned-codes.json",
    mime: "application/json",
    metrics: { codes: rows.filter((r) => r.text).length, images: rows.length },
  }
}
