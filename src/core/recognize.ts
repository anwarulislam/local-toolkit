import type { Descriptor } from "./handoff"
// Limit reads and concurrency. All recognition happens locally before navigation.
export async function recognizeFiles(
  files: readonly File[],
): Promise<Descriptor[]> {
  const { fileTypeFromBuffer } = await import("file-type")
  const results: Descriptor[] = []
  for (let i = 0; i < files.length; i += 8) {
    results.push(
      ...(await Promise.all(
        files.slice(i, i + 8).map(async (file) => {
          try {
            const bytes = new Uint8Array(
              await file.slice(0, 16384).arrayBuffer(),
            )
            const type = await fileTypeFromBuffer(bytes).catch(() => undefined)
            if (type)
              return { name: file.name, type: type.mime, extension: type.ext }
          } catch {
            /* Some providers allow metadata access before the file can be read. */
          }
          return { name: file.name, type: file.type }
        }),
      )),
    )
  }
  return results
}
