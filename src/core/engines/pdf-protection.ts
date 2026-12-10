import type { Engine, Options } from "../types"
export function protectionArgs(id: string, o: Options) {
  const args = ["/input.pdf"]
  if (o.current !== undefined) args.push("--password=" + o.current)
  if (id === "pdf-unlock") return [...args, "--decrypt", "/output.pdf"]
  if (!o.password && id !== "pdf-restrict")
    throw new Error("Enter a new password.")
  if (!o.password && !o.restrict)
    throw new Error("Choose a password or enable permission restrictions.")
  const bits = o.encryption === "AES-128" ? "128" : "256"
  args.push(
    "--encrypt",
    String(o.password),
    String(o.owner || crypto.randomUUID()),
    bits,
  )
  if (bits === "128") args.push("--use-aes=y")
  if (o.restrict) {
    args.push("--print=" + (!o.print ? "none" : o.fullPrint ? "full" : "low"))
    for (const [flag, key] of [
      ["extract", "extract"],
      ["modify-other", "modify"],
      ["annotate", "annotate"],
      ["form", "form"],
      ["assemble", "assemble"],
      ["accessibility", "accessibility"],
    ])
      args.push("--" + flag + "=" + (o[key] ? "y" : "n"))
  }
  return [...args, "--", "/output.pdf"]
}
export function processPdf(
  file: Blob,
  args: string[],
  signal?: AbortSignal,
): Promise<Blob> {
  if (file.size > 64 * 1024 * 1024)
    throw new Error("Choose a PDF up to 64 MiB.")
  signal?.throwIfAborted()
  return new Promise((resolve, reject) => {
    const worker = new Worker("/workers/pdf-protection.js"),
      close = () => {
        signal?.removeEventListener("abort", abort)
        worker.terminate()
      },
      abort = () => {
        close()
        reject(signal?.reason)
      }
    signal?.addEventListener("abort", abort, { once: true })
    worker.onmessage = ({ data }) => {
      close()
      if (data.error) reject(new Error(data.error))
      else resolve(data.value)
    }
    worker.onerror = () => {
      close()
      reject(new Error("Unable to load the local PDF processor."))
    }
    worker.postMessage({ file, args })
  })
}
export const runProtection: Engine = async (input, o, id, context) => ({
  value: await processPdf(
    input as Blob,
    protectionArgs(id, o),
    context?.signal,
  ),
  mime: "application/pdf",
  filename: id.slice(4) + ".pdf",
})
