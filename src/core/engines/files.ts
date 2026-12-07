import { fileTypeFromBuffer } from "file-type"
import { zipSync, unzipSync } from "fflate"
import type { Engine, Result } from "../types"
const json = (obj: unknown): Result => ({
  value: JSON.stringify(obj, null, 2),
  mime: "application/json",
  filename: "report.json",
})
function name(f: Blob, n = 0) {
  return typeof (f as File).name === "string"
    ? (f as File).name
    : "file-" + (n + 1)
}
function hex(b: Uint8Array, offset = 0) {
  const lines = []
  for (let i = 0; i < b.length; i += 16) {
    const chunk = b.subarray(i, i + 16)
    lines.push(
      (i + offset).toString(16).padStart(8, "0") +
        "  " +
        Array.from(chunk, (x) => x.toString(16).padStart(2, "0"))
          .join(" ")
          .padEnd(47) +
        "  " +
        Array.from(chunk, (x) =>
          x >= 32 && x < 127 ? String.fromCharCode(x) : ".",
        ).join(""),
    )
  }
  return lines.join("\n")
}
async function digest(f: Blob, algo = "SHA-256") {
  return Array.from(
    new Uint8Array(await crypto.subtle.digest(algo, await f.arrayBuffer())),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("")
}
export const runFile: Engine = async (input, o, id): Promise<Result> => {
  const items = Array.isArray(input) ? input : [input as Blob],
    f = items[0]
  if (
    items.length > 1000 ||
    items.reduce((sum, x) => sum + x.size, 0) > 64 * 1024 * 1024
  )
    throw new Error("This tool supports up to 1,000 files and 64 MiB per job.")
  if (id === "file-hash")
    return {
      value: await digest(f, String(o.algorithm)),
      mime: "text/plain",
      filename: "digest.txt",
      metrics: { Algorithm: String(o.algorithm), Bytes: f.size },
    }
  if (id === "hex-viewer") {
    const offset = Number(o.offset)
    if (offset > f.size)
      throw new Error("The offset is beyond the end of the file.")
    return {
      value: hex(
        new Uint8Array(
          await f.slice(offset, offset + Number(o.length)).arrayBuffer(),
        ),
        offset,
      ),
      mime: "text/plain",
      filename: "hex.txt",
    }
  }
  if (id === "file-compare") {
    if (items.length !== 2) throw new Error("Select exactly two files.")
    const a = new Uint8Array(await f.arrayBuffer()),
      b = new Uint8Array(await items[1].arrayBuffer())
    let differences = Math.abs(a.length - b.length),
      first: number | null = null
    for (let i = 0; i < Math.min(a.length, b.length); i++)
      if (a[i] !== b[i]) {
        differences++
        first ??= i
      }
    if (a.length !== b.length) first ??= Math.min(a.length, b.length)
    return json({
      identical: differences === 0,
      differingBytes: differences,
      firstDifference: first,
      sizes: [a.length, b.length],
    })
  }
  if (id === "duplicate-files") {
    const groups = new Map<string, string[]>()
    for (const [i, item] of items.entries()) {
      const key = await digest(item)
      groups.set(key, [...(groups.get(key) ?? []), name(item, i)])
    }
    return json(
      [...groups]
        .filter(([, v]) => v.length > 1)
        .map(([sha256, files]) => ({ sha256, files })),
    )
  }
  if (id === "zip-create") {
    const entries: Record<string, Uint8Array> = Object.create(null)
    for (const [i, item] of items.entries()) {
      const raw =
        name(item, i)
          .split(/[\\/]/)
          .at(-1)
          // oxlint-disable-next-line no-control-regex -- Archive names cannot contain control characters.
          ?.replace(/[\x00-\x1f:]/g, "_") ?? ""
      const base = raw && !/^\.+$/.test(raw) ? raw : "file-" + (i + 1)
      let n = 1,
        key = base
      while (Object.hasOwn(entries, key)) key = ++n + "-" + base
      entries[key] = new Uint8Array(await item.arrayBuffer())
    }
    return {
      value: new Blob([new Uint8Array(zipSync(entries, { level: 6 }))], {
        type: "application/zip",
      }),
      mime: "application/zip",
      filename: "bundle.zip",
      metrics: { Files: items.length },
    }
  }
  if (id === "zip-browser") {
    const list: { name: string; compressed: number; bytes: number }[] = []
    unzipSync(new Uint8Array(await f.arrayBuffer()), {
      filter(entry) {
        if (list.length >= 10000)
          throw new Error("More than 10,000 entries in this archive.")
        list.push({
          name: entry.name,
          compressed: entry.size,
          bytes: entry.originalSize,
        })
        return false
      },
    })
    return json(list)
  }
  const head = new Uint8Array(await f.slice(0, 65536).arrayBuffer())
  let type: Awaited<ReturnType<typeof fileTypeFromBuffer>>
  try {
    type = await fileTypeFromBuffer(head)
  } catch {
    type = undefined
  }
  const facts = {
    name: name(f),
    bytes: f.size,
    detectedMime: type?.mime ?? "unknown",
    detectedExtension: type?.ext ?? "unknown",
    declaredMime: f.type || "unknown",
  }
  return id === "file-inspector"
    ? json({
        ...facts,
        sha256: await digest(f),
        firstBytes: hex(head.subarray(0, 512)),
      })
    : json(facts)
}
