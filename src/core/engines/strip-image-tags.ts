const enc = new TextEncoder(),
  name = (b: Uint8Array, at: number, n = 4) =>
    String.fromCharCode(...b.subarray(at, at + n))
export function concatParts(parts: Uint8Array[]) {
  const b = new Uint8Array(parts.reduce((n, x) => n + x.length, 0))
  let pos = 0
  for (const p of parts) {
    b.set(p, pos)
    pos += p.length
  }
  return b
}
function orientationTag(o: number) {
  return Uint8Array.of(
    0x4d,
    0x4d,
    0,
    42,
    0,
    0,
    0,
    8,
    0,
    1,
    1,
    0x12,
    0,
    3,
    0,
    0,
    0,
    1,
    0,
    o,
    0,
    0,
    0,
    0,
    0,
    0,
  )
}
function jpeg(b: Uint8Array, orientation: number) {
  const chunks = [b.subarray(0, 2)]
  if (orientation > 1) {
    const data = concatParts([
      enc.encode("Exif\0\0"),
      orientationTag(orientation),
    ])
    chunks.push(Uint8Array.of(255, 225, 0, data.length + 2), data)
  }
  let i = 2
  while (i < b.length) {
    if (b[i++] !== 255) throw Error("Invalid JPEG marker.")
    while (b[i] === 255) i++
    const m = b[i++],
      start = i - 2
    if (m === 217) {
      chunks.push(b.subarray(start, i))
      return concatParts(chunks)
    }
    if (m === 1 || (m >= 208 && m <= 215)) {
      chunks.push(b.subarray(start, i))
      continue
    }
    const len = b[i] * 256 + b[i + 1],
      end = i + len
    if (len < 2 || end > b.length) throw Error("Invalid JPEG segment.")
    if (m === 224 && name(b, i + 2, 5) === "JFIF\0" && len >= 16) {
      const jf = b.slice(start, start + 18)
      jf[2] = 0
      jf[3] = 16
      jf[16] = jf[17] = 0
      chunks.push(jf)
    } else if (m === 238 && name(b, i + 2, 5) === "Adobe" && len === 14)
      chunks.push(b.subarray(start, end))
    else if ((m < 224 || m > 239) && m !== 254)
      chunks.push(b.subarray(start, end))
    i = end
    if (m === 218) {
      const scan = i
      while (i < b.length) {
        if (b[i++] !== 255) continue
        let j = i
        while (b[j] === 255) j++
        const code = b[j]
        if (code === 0 || (code >= 208 && code <= 215)) {
          i = j + 1
          continue
        }
        i--
        break
      }
      chunks.push(b.subarray(scan, i))
    }
  }
  throw Error("JPEG end marker is missing.")
}
function pngChunk(type: string, data: Uint8Array) {
  const b = new Uint8Array(12 + data.length),
    dv = new DataView(b.buffer)
  dv.setUint32(0, data.length)
  b.set(enc.encode(type), 4)
  b.set(data, 8)
  let crc = 0xffffffff
  for (const v of b.subarray(4, b.length - 4)) {
    crc ^= v
    for (let j = 0; j < 8; j++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
  }
  dv.setUint32(b.length - 4, ~crc >>> 0)
  return b
}
function png(b: Uint8Array, o: number) {
  const parts = [b.subarray(0, 8)],
    dv = new DataView(b.buffer, b.byteOffset, b.byteLength)
  let at = 8
  while (at + 12 <= b.length) {
    const len = dv.getUint32(at),
      t = name(b, at + 4),
      end = at + len + 12
    if (end > b.length) throw Error("Invalid PNG chunk.")
    if (
      [
        "IHDR",
        "PLTE",
        "IDAT",
        "IEND",
        "tRNS",
        "sRGB",
        "gAMA",
        "cHRM",
        "sBIT",
        "bKGD",
        "acTL",
        "fcTL",
        "fdAT",
        "cICP",
        "mDCV",
        "cLLI",
      ].includes(t)
    )
      parts.push(b.subarray(at, end))
    if (t === "IHDR" && o > 1) parts.push(pngChunk("eXIf", orientationTag(o)))
    at = end
    if (t === "IEND") return concatParts(parts)
  }
  throw Error("PNG end marker is missing.")
}
function webChunk(t: string, data: Uint8Array) {
  const b = new Uint8Array(8 + data.length + (data.length % 2))
  b.set(enc.encode(t))
  new DataView(b.buffer).setUint32(4, data.length, true)
  b.set(data, 8)
  return b
}
function webp(b: Uint8Array, o: number) {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength),
    limit = dv.getUint32(4, true) + 8
  if (limit > b.length) throw Error("Invalid WebP length.")
  const parts: Uint8Array[] = []
  let at = 12,
    hasExt = false
  while (at + 8 <= limit) {
    const t = name(b, at),
      len = dv.getUint32(at + 4, true),
      end = at + 8 + len + (len % 2)
    if (end > limit) throw Error("Invalid WebP chunk.")
    if (t === "VP8X") {
      const v = b.slice(at + 8, at + 8 + len)
      v[0] = (v[0] & ~(0x20 | 0x08 | 0x04)) | (o > 1 ? 8 : 0)
      parts.push(webChunk(t, v))
      hasExt = true
    } else if (["VP8 ", "VP8L", "ALPH", "ANIM", "ANMF"].includes(t))
      parts.push(b.subarray(at, end))
    at = end
  }
  if (at !== limit) throw Error("Invalid WebP container.")
  if (hasExt && o > 1) parts.push(webChunk("EXIF", orientationTag(o)))
  const body = concatParts([enc.encode("WEBP"), ...parts]),
    head = new Uint8Array(8)
  head.set(enc.encode("RIFF"))
  new DataView(head.buffer).setUint32(4, body.length, true)
  return concatParts([head, body])
}
export function stripTags(b: Uint8Array, orientation = 1) {
  const o =
    Number.isInteger(orientation) && orientation <= 8 && orientation >= 1
      ? orientation
      : 1
  if (b[0] === 255 && b[1] === 216)
    return { bytes: jpeg(b, o), mime: "image/jpeg", ext: "jpg" }
  if (b[0] === 137 && name(b, 1, 3) === "PNG")
    return { bytes: png(b, o), mime: "image/png", ext: "png" }
  if (name(b, 0) === "RIFF" && name(b, 8) === "WEBP")
    return { bytes: webp(b, o), mime: "image/webp", ext: "webp" }
  return null
}
