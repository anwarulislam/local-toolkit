import { zipSync, strToU8 } from "fflate"
import { validate, type Engine, type Options, type BatchItem } from "../types"
import { batchSpecs, checkBatchSize, batchLimit } from "./batch-specs"
import { runImage, detectImage } from "./image"

function outputName(
  name: string,
  suffix: string,
  ext: string,
  used: Set<string>,
) {
  // oxlint-disable-next-line no-control-regex -- Strip forbidden filename characters before archiving.
  const clean = (s: string) => s.replace(/[\x00-\x1f<>:"/\\|?*]/g, "_")
  let base =
    clean(name.split(/[\\/]/).pop() ?? "")
      .replace(/\.[^.]*$/, "")
      .slice(0, 100) + clean(suffix).slice(0, 40)
  base = base.replace(/^[. ]+|[. ]+$/g, "") || "image"
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(base))
    base = "_" + base
  let n = 1,
    key = base + "." + ext
  while (used.has(key.toLowerCase())) key = base + "-" + ++n + "." + ext
  used.add(key.toLowerCase())
  return key
}
export const runBatch: Engine = async (input, defaults, id, context = {}) => {
  const files = input as Blob[],
    spec = batchSpecs.find((s) => s.id === id)!
  checkBatchSize(files)
  if (context.itemOptions && context.itemOptions.length > files.length)
    throw new Error("More item settings than images.")
  const entries: Record<string, Uint8Array> = Object.create(null),
    used = new Set<string>(),
    items: BatchItem[] = []
  let total = 0,
    exported = 0,
    sourceBytes = 0
  for (const [index, file] of files.entries()) {
    context.signal?.throwIfAborted()
    const name = (file as File).name || "image-" + (index + 1)
    let item: BatchItem
    try {
      const o = validate(spec.fields, {
        ...defaults,
        ...context.itemOptions?.[index],
      })
      if (!/^#[0-9a-f]{6}$/i.test(String(o.backgroundColor)))
        throw new Error("Use a six-digit hex color for the JPEG background.")
      const source = detectImage(
        new Uint8Array(await file.slice(0, 64).arrayBuffer()),
      )
      const options: Options = {
        format:
          o.format === "Same" && ["gif", "bmp"].includes(source)
            ? "PNG"
            : o.format,
        quality: o.quality,
        backgroundColor: o.backgroundColor,
      }
      if (o.resize === "Max size") options.limit = o.longest
      if (o.resize === "Percent")
        Object.assign(options, { mode: "Percentage", percent: o.percent })
      if (o.resize === "Exact")
        Object.assign(options, {
          mode: "Pixels",
          width: o.width,
          height: o.height,
        })
      const r = await runImage(file, options, "image-convert")
      const blob = r.value as Blob
      if (total + blob.size > batchLimit)
        throw new Error("Archive output exceeds the 96 MiB limit.")
      const bytes = new Uint8Array(await blob.arrayBuffer())
      const output = outputName(
        name,
        String(o.suffix),
        r.filename.split(".").pop()!,
        used,
      )
      entries[output] = bytes
      total += bytes.length
      sourceBytes += file.size
      exported++
      item = {
        index,
        name,
        output,
        bytes: bytes.length,
        inputBytes: file.size,
        dimensions: String(r.metrics?.Dimensions),
      }
    } catch (e) {
      item = {
        index,
        name,
        inputBytes: file.size,
        error: e instanceof Error ? e.message : "Could not process image.",
      }
    }
    items.push(item)
    context.onItem?.(item)
  }
  context.signal?.throwIfAborted()
  if (!exported) throw new Error("No images were exported. " + items[0]?.error)
  entries["manifest.json"] = strToU8(JSON.stringify(items, null, 2))
  return {
    value: new Blob([new Uint8Array(zipSync(entries, { level: 0 }))], {
      type: "application/zip",
    }),
    mime: "application/zip",
    filename: id + ".zip",
    metrics: {
      Exported: exported,
      Skipped: files.length - exported,
      "Input bytes": sourceBytes,
      "Output bytes": total,
      "Size change": ((total / sourceBytes - 1) * 100).toFixed(1) + "%",
    },
    items,
  }
}
