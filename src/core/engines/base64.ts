import { base64, base64nopad, base64urlnopad } from "@scure/base"
import type { Engine } from "../types"
const ext: Record<string, string> = {
  "text/plain": "txt",
  "text/html": "html",
  "text/csv": "csv",
  "application/json": "json",
  "application/pdf": "pdf",
  "application/zip": "zip",
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/svg+xml": "svg",
  "image/gif": "gif",
  "audio/mpeg": "mp3",
  "video/mp4": "mp4",
}
export function decodeBytes(input: string) {
  const raw = input.trim(),
    data = /^data:([^,]*);base64,([\s\S]*)$/i.exec(raw)
  if (!data && /^data:/i.test(raw)) throw new Error("Choose a Base64 data URL.")
  const s = (data ? data[2] : raw).replace(/\s+/g, ""),
    unpadded = s.replace(/=+$/, "")
  if (
    !/^[\w+/-]*={0,2}$/.test(s) ||
    (s.includes("=") && s.length % 4) ||
    (/[-_]/.test(s) && /[+/]/.test(s))
  )
    throw new Error("Invalid Base64 alphabet or padding.")
  const mime = data?.[1]?.split(";")[0] || "application/octet-stream"
  try {
    return {
      bytes: Uint8Array.from(
        /[-_]/.test(unpadded)
          ? base64urlnopad.decode(unpadded)
          : base64nopad.decode(unpadded),
      ),
      mime,
    }
  } catch {
    throw new Error("Invalid Base64 input.")
  }
}
export const runB64: Engine = async (input, o) => {
  if (o.direction === "Decode") {
    const text = input instanceof Blob ? await input.text() : String(input),
      { bytes, mime } = decodeBytes(text),
      binary = o.output === "File"
    let value: Blob | string
    if (binary) value = new Blob([bytes], { type: mime })
    else {
      try {
        value = new TextDecoder("utf-8", { fatal: true }).decode(bytes)
      } catch {
        throw new Error(
          "The decoded bytes are not UTF-8 text. Switch to File to download them.",
        )
      }
    }
    return {
      value,
      mime: binary ? mime : "text/plain",
      filename: "decoded." + (binary ? ext[mime] || "bin" : "txt"),
      metrics: { bytes: bytes.length, status: bytes.length + " decoded bytes" },
    }
  }
  const file = input instanceof Blob,
    bytes = file
      ? new Uint8Array(await input.arrayBuffer())
      : new TextEncoder().encode(String(input)),
    mime = file ? input.type || "application/octet-stream" : "text/plain",
    value =
      o.format === "Base64URL"
        ? base64urlnopad.encode(bytes)
        : (o.format === "Data URL" ? "data:" + mime + ";base64," : "") +
          base64.encode(bytes)
  return {
    value,
    mime: "text/plain",
    filename: "encoded.txt",
    metrics: {
      bytes: bytes.length,
      status: bytes.length + " B → " + value.length + " B as " + o.format,
    },
  }
}
