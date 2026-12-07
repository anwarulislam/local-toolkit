import { base64 } from "@scure/base"
import type { Engine } from "../types"
const enc = new TextEncoder(),
  iterations = 600000,
  magic = [69, 86, 82, 89, 1],
  mime = "application/octet-stream"
function safeName(v: string) {
  return (
    v
      .split(/[\\/]/)
      .at(-1)
      ?.replace(/[\p{Cc}]/gu, "")
      .replace(/^\.+$/, "") || "decrypted.bin"
  )
}
export const runCipher: Engine = async (input, o, id) => {
  if (!o.password) throw new Error("Enter a password.")
  const encrypt = id.startsWith("encrypt"),
    text = id.endsWith("text"),
    password = enc.encode(String(o.password)),
    source =
      input instanceof Blob
        ? new Uint8Array(await input.arrayBuffer())
        : encrypt
          ? enc.encode(String(input))
          : Uint8Array.from(base64.decode(String(input).replace(/\s/g, ""))),
    name = input instanceof File ? safeName(input.name) : "file"
  const header = encrypt ? new Uint8Array(37) : source.slice(0, 37)
  if (encrypt) {
    header.set(magic)
    new DataView(header.buffer).setUint32(5, iterations)
    crypto.getRandomValues(header.subarray(9, 25))
    crypto.getRandomValues(header.subarray(25, 37))
  } else if (
    source.length < 55 ||
    magic.some((x, i) => x !== header[i]) ||
    new DataView(header.buffer).getUint32(5) !== iterations
  )
    throw new Error("Unsupported encrypted file or damaged header.")
  const material = await crypto.subtle.importKey(
    "raw",
    password,
    "PBKDF2",
    false,
    ["deriveKey"],
  )
  password.fill(0)
  const key = await crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt: header.subarray(9, 25),
        iterations,
        hash: "SHA-256",
      },
      material,
      { name: "AES-GCM", length: 256 },
      false,
      [encrypt ? "encrypt" : "decrypt"],
    ),
    params = {
      name: "AES-GCM",
      iv: header.subarray(25, 37),
      additionalData: header,
      tagLength: 128,
    }
  if (encrypt) {
    const filename = enc.encode(text ? "" : name)
    if (filename.length > 65535) throw new Error("Filename is too long.")
    const plain = new Uint8Array(2 + filename.length + source.length)
    new DataView(plain.buffer).setUint16(0, filename.length)
    plain.set(filename, 2)
    plain.set(source, 2 + filename.length)
    const cipher = await crypto.subtle.encrypt(params, key, plain)
    plain.fill(0)
    const all = new Uint8Array(37 + cipher.byteLength)
    all.set(header)
    all.set(new Uint8Array(cipher), 37)
    return {
      value: text ? base64.encode(all) : new Blob([all], { type: mime }),
      filename: text ? "encrypted.txt" : name + ".enc",
      mime: text ? "text/plain" : mime,
    }
  }
  let plain: Uint8Array<ArrayBuffer>
  try {
    plain = new Uint8Array(
      await crypto.subtle.decrypt(params, key, source.slice(37)),
    )
  } catch {
    throw new Error(
      "Could not decrypt. Check the password and that the data is intact.",
    )
  }
  const len = new DataView(plain.buffer).getUint16(0)
  if (len > plain.length - 2)
    throw new Error("Invalid filename in encrypted data.")
  const filename = safeName(
      new TextDecoder().decode(plain.subarray(2, 2 + len)),
    ),
    bytes = plain.slice(2 + len)
  plain.fill(0)
  return {
    value: text
      ? new TextDecoder("utf-8", { fatal: true }).decode(bytes)
      : new Blob([bytes], { type: mime }),
    filename: text ? "decrypted.txt" : filename,
    mime: text ? "text/plain" : mime,
  }
}
