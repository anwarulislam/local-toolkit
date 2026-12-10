import { ZipReader, BlobReader, BlobWriter, ZipWriter } from "@zip.js/zip.js"
import type { Engine } from "../types"
const maxBytes = 128 * 1024 * 1024
export function archivePath(path: string) {
  const parts = path.replaceAll("\\", "/").split("/")
  if (
    parts.some(
      (p) =>
        !p || p === "." || p === ".." || p.includes(":") || p.includes("\0"),
    )
  )
    throw new Error("Invalid archive path: " + path)
  return parts
}
export const runArchive: Engine = async (input, o, _id, context) => {
  const reader = new ZipReader(new BlobReader(input as Blob), {
    useWebWorkers: false,
  })
  try {
    const entries = (await reader.getEntries()).filter((e) => !e.directory)
    if (entries.length > 10000)
      throw new Error("Choose an archive with up to 10,000 files.")
    if (o.output === "List")
      return {
        value: JSON.stringify(
          entries.map((e) => ({
            name: e.filename,
            bytes: e.uncompressedSize,
            compressed: e.compressedSize,
            method: e.compressionMethod,
            modified: e.lastModDate,
          })),
        ),
        filename: "entries.json",
        mime: "application/json",
      }
    const indices: unknown = o.entries
      ? JSON.parse(String(o.entries))
      : entries.map((_, i) => i)
    if (
      !Array.isArray(indices) ||
      !indices.length ||
      indices.some((i) => !Number.isInteger(i) || !entries[i]) ||
      new Set(indices).size !== indices.length
    )
      throw new Error("Select valid archive entries.")
    const selected = indices.map((i) => entries[i])
    if (selected.reduce((n, e) => n + e.uncompressedSize, 0) > maxBytes)
      throw new Error("Select up to 128 MiB per export.")
    if (o.output === "File" && selected.length !== 1)
      throw new Error("Select one file to extract.")
    const writer = new ZipWriter(new BlobWriter("application/zip"), {
      useWebWorkers: false,
    })
    for (const entry of selected) {
      const parts = archivePath(entry.filename)
      const value = await entry.getData(new BlobWriter(), {
        checkSignature: true,
        signal: context?.signal,
      })
      if (o.output === "File")
        return {
          value,
          mime: "application/octet-stream",
          filename: parts.at(-1)!,
        }
      await writer.add(parts.join("/"), new BlobReader(value), {
        level: 0,
        lastModDate: entry.lastModDate,
      })
    }
    return {
      value: await writer.close(),
      filename: "extracted.zip",
      mime: "application/zip",
    }
  } finally {
    await reader.close()
  }
}
