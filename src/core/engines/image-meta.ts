import ExifReader from "exifreader"
import { zipSync } from "fflate"
import type { Engine } from "../types"
import { stripTags } from "./strip-image-tags"
import { checkBatchSize } from "./batch-specs"
export type MetaReport = {
  groups: Record<string, Record<string, string>>
  technical: Record<string, string>
  orientation: number
  width: number
  height: number
  total: number
}
export async function inspectPhoto(bytes: Uint8Array) {
  const report: MetaReport = {
    groups: {},
    technical: {},
    orientation: 1,
    width: 0,
    height: 0,
    total: 0,
  }
  let tags: Record<string, Record<string, unknown>>
  try {
    tags = (await ExifReader.load(bytes, {
      expanded: true,
      async: true,
    })) as unknown as typeof tags
  } catch {
    return report
  }
  for (const [group, values] of Object.entries(tags)) {
    if (
      !values ||
      typeof values !== "object" ||
      ["Thumbnail", "mpf", "makerNotes"].includes(group)
    )
      continue
    for (const [name, item] of Object.entries(values)) {
      if (!item || typeof item === "function" || ArrayBuffer.isView(item))
        continue
      const t = item as { description?: unknown; value?: unknown },
        v = t.description ?? (typeof item === "object" ? undefined : item)
      if (v === undefined || (typeof v === "object" && !Array.isArray(v)))
        continue
      const text = (
        Array.isArray(v) ? v.slice(0, 24).join(", ") : String(v)
      ).slice(0, 2000)
      if (!text) continue
      const n = Number(Array.isArray(t.value) ? t.value[0] : (t.value ?? v))
      if (/^(Image Width|ImageWidth|PixelXDimension)$/.test(name) && n > 0)
        report.width = n
      if (/^(Image Height|ImageHeight|PixelYDimension)$/.test(name) && n > 0)
        report.height = n
      if (name === "Orientation" && Number.isInteger(n) && n >= 1 && n <= 8)
        report.orientation = n
      const section =
        group === "gps" || /gps|latitude|longitude|altitude/i.test(name)
          ? "Location"
          : /date|timeoriginal|timestamp/i.test(name)
            ? "Dates"
            : /author|artist|software|copyright|description|creator|comment|owner|title|keyword|caption/i.test(
                  name,
                )
              ? "Software & author"
              : /make$|model|lens|serial|exposure|aperture|fnumber|iso|focal|shutter|flash|metering|balance/i.test(
                    name,
                  )
                ? "Camera"
                : name === "Orientation"
                  ? "Image"
                  : ["xmp", "iptc", "pngText", "photoshop"].includes(group)
                    ? "Other metadata"
                    : ""
      const dest = section ? (report.groups[section] ||= {}) : report.technical
      dest[name.replace(/([a-z])([A-Z])/g, "$1 $2")] = text
    }
  }
  report.total =
    Object.values(report.groups).reduce(
      (a, v) => a + Object.keys(v).length,
      0,
    ) + Object.keys(report.technical).length
  return report
}
export async function cleanPhoto(file: Blob) {
  if (file.size > 100 * 1024 * 1024) throw Error("Image exceeds 100 MiB.")
  const bytes = new Uint8Array(await file.arrayBuffer()),
    report = await inspectPhoto(bytes),
    s = stripTags(bytes, report.orientation)
  let value: Blob
  if (s) value = new Blob([s.bytes], { type: s.mime })
  else {
    const im = await createImageBitmap(file)
    try {
      if (im.width * im.height > 64000000)
        throw Error("Image exceeds 64 megapixels.")
      const c = new OffscreenCanvas(im.width, im.height)
      c.getContext("2d")!.drawImage(im, 0, 0)
      value = await c.convertToBlob({ type: "image/png" })
    } finally {
      im.close()
    }
  }
  const original =
      ((file as File).name || "photo").split(/[/\\]/).pop() || "photo",
    filename =
      (original.replace(/\.[^.]+$/, "") || "photo") +
      "-clean." +
      (s?.ext || "png")
  return {
    value,
    mime: value.type,
    filename,
    original,
    report,
    removed: Math.max(0, file.size - value.size),
    lossless: !!s,
  }
}
export const runMeta: Engine = async (input, _, id, ctx) => {
  if (id === "image-metadata" || id === "exif-viewer") {
    const file = input as Blob
    if (file.size > 100 * 1024 * 1024) throw Error("Image exceeds 100 MiB.")
    const report = await inspectPhoto(new Uint8Array(await file.arrayBuffer()))
    return {
      value: JSON.stringify(report, null, 2),
      mime: "application/json",
      filename: "metadata.json",
    }
  }
  const files = input as Blob[]
  checkBatchSize(files)
  const entries: Record<string, Uint8Array> = Object.create(null),
    items = []
  for (const [index, f] of files.entries()) {
    ctx?.signal?.throwIfAborted()
    const r = await cleanPhoto(f)
    if (files.length === 1)
      return {
        value: r.value,
        mime: r.mime,
        filename: r.filename,
        metrics: { removed: r.removed },
      }
    let name = r.filename
    for (let n = 2; Object.hasOwn(entries, name); n++)
      name = r.filename.replace(/(\.[^.]+)$/, " (" + n + ")$1")
    entries[name] = new Uint8Array(await r.value.arrayBuffer())
    const item = { index, name: r.original, output: name, bytes: r.value.size }
    items.push(item)
    ctx?.onItem?.(item)
  }
  return {
    value: new Blob([new Uint8Array(zipSync(entries, { level: 0 }))], {
      type: "application/zip",
    }),
    mime: "application/zip",
    filename: "clean-photos.zip",
    items,
  }
}
