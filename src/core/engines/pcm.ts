export type PCM = { rate: number; channels: Float32Array[] }
export const seconds = (a: PCM) => a.channels[0].length / a.rate
export const audioClock = (s: number, fine = true) =>
  Math.floor(s / 60) +
  ":" +
  String(Math.floor(s) % 60).padStart(2, "0") +
  (fine
    ? "." + String(Math.floor(s * 100 + 0.00001) % 100).padStart(2, "0")
    : "")
export function guardSamples(length: number, ch: number) {
  if (
    !Number.isSafeInteger(length) ||
    length < 1 ||
    ch < 1 ||
    ch > 32 ||
    length * ch > 32000000
  )
    throw new Error("Use audio with up to 32 million decoded channel samples.")
}
export function wavBytes(a: PCM, depth: string) {
  const n = a.channels[0].length,
    ch = a.channels.length,
    bits = depth === "24-bit" ? 24 : depth === "32-bit float" ? 32 : 16,
    b = bits / 8
  guardSamples(n, ch)
  const data = new Uint8Array(44 + n * ch * b),
    v = new DataView(data.buffer),
    tag = (p: number, s: string) => {
      for (let i = 0; i < s.length; i++) data[p + i] = s.charCodeAt(i)
    }
  tag(0, "RIFF")
  v.setUint32(4, data.length - 8, true)
  tag(8, "WAVE")
  tag(12, "fmt ")
  v.setUint32(16, 16, true)
  v.setUint16(20, b === 4 ? 3 : 1, true)
  v.setUint16(22, ch, true)
  v.setUint32(24, a.rate, true)
  v.setUint32(28, a.rate * ch * b, true)
  v.setUint16(32, ch * b, true)
  v.setUint16(34, bits, true)
  tag(36, "data")
  v.setUint32(40, data.length - 44, true)
  let pos = 44
  for (let i = 0; i < n; i++)
    for (const c of a.channels) {
      const x = Math.max(-1, Math.min(1, c[i]))
      if (b === 4) v.setFloat32(pos, x, true)
      else {
        const y = Math.round(
          x * (x < 0 ? 2 ** (bits - 1) : 2 ** (bits - 1) - 1),
        )
        if (b === 2) v.setInt16(pos, y, true)
        else {
          data[pos] = y
          data[pos + 1] = y >> 8
          data[pos + 2] = y >> 16
        }
      }
      pos += b
    }
  return data
}
export function readWav(bytes: Uint8Array): PCM | null {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength),
    txt = (i: number) => String.fromCharCode(...bytes.subarray(i, i + 4))
  if (bytes.length < 44 || txt(0) !== "RIFF" || txt(8) !== "WAVE") return null
  let type = 0,
    ch = 0,
    rate = 0,
    bits = 0,
    stride = 0
  for (let p = 12; p + 8 <= bytes.length;) {
    const key = txt(p),
      len = v.getUint32(p + 4, true),
      s = p + 8
    if (s + len > bytes.length) throw new Error("The WAV file is truncated.")
    if (key === "fmt " && len >= 16) {
      type = v.getUint16(s, true)
      ch = v.getUint16(s + 2, true)
      rate = v.getUint32(s + 4, true)
      stride = v.getUint16(s + 12, true)
      bits = v.getUint16(s + 14, true)
      if (type === 0xfffe && len >= 40) type = v.getUint16(s + 24, true)
    }
    if (key === "data" && type) {
      if (!(
        (type === 1 && [8, 16, 24, 32].includes(bits)) ||
        (type === 3 && [32, 64].includes(bits))
      ))
        return null
      if (rate < 1000 || rate > 384000 || stride !== (ch * bits) / 8)
        throw new Error("Invalid WAV sample format.")
      const n = Math.floor(len / stride)
      guardSamples(n, ch)
      const channels = Array.from({ length: ch }, () => new Float32Array(n))
      let j = s
      for (let i = 0; i < n; i++)
        for (const c of channels) {
          c[i] =
            type === 3
              ? bits === 32
                ? v.getFloat32(j, true)
                : v.getFloat64(j, true)
              : bits === 8
                ? (bytes[j] - 128) / 128
                : bits === 16
                  ? v.getInt16(j, true) / 32768
                  : bits === 24
                    ? (((bytes[j] << 8) |
                        (bytes[j + 1] << 16) |
                        (bytes[j + 2] << 24)) >>
                        8) /
                      8388608
                    : v.getInt32(j, true) / 2147483648
          j += bits / 8
        }
      return { channels, rate }
    }
    p = s + len + (len % 2)
  }
  return null
}
export async function decodeAudio(file: Blob): Promise<PCM> {
  if (!file.size || file.size > 96 * 1024 * 1024)
    throw new Error("Choose audio up to 96 MiB.")
  const bytes = new Uint8Array(await file.arrayBuffer()),
    wav = readWav(bytes)
  if (wav) return wav
  if (typeof OfflineAudioContext === "undefined")
    throw new Error("This file needs a browser audio decoder.")
  let rate = 44100
  try {
    const { parseBlob } = await import("music-metadata"),
      m = await parseBlob(file, { skipCovers: true })
    rate = m.format.sampleRate || rate
    if (m.format.duration && m.format.numberOfChannels)
      guardSamples(
        Math.round(m.format.duration * rate),
        m.format.numberOfChannels,
      )
  } catch (e) {
    if (e instanceof Error && e.message.includes("32 million")) throw e
  }
  const ctx = new OfflineAudioContext(2, 1, rate),
    a = await ctx.decodeAudioData(bytes.buffer).catch(() => {
      throw new Error("No readable audio track was found in this file.")
    })
  guardSamples(a.length, a.numberOfChannels)
  return {
    rate: a.sampleRate,
    channels: Array.from({ length: a.numberOfChannels }, (_, i) =>
      a.getChannelData(i),
    ),
  }
}
export function envelope(a: PCM, bins: number) {
  const n = a.channels[0].length,
    peaks = new Float32Array(bins),
    stride = Math.max(1, Math.floor(n / (bins * 256)))
  for (const c of a.channels)
    for (let i = 0; i < n; i += stride) {
      const j = Math.floor((i * bins) / n)
      peaks[j] = Math.max(peaks[j], Math.abs(c[i]))
    }
  return peaks
}
export function audioLevel(a: PCM) {
  let peak = 0,
    sum = 0
  for (const c of a.channels)
    for (const v of c) {
      peak = Math.max(peak, Math.abs(v))
      sum += v * v
    }
  return {
    peak,
    rms: Math.sqrt(sum / (a.channels.length * a.channels[0].length)),
  }
}
export function interpolate(c: Float32Array, n: number) {
  const out = new Float32Array(n),
    ratio = c.length / n
  for (let i = 0; i < n; i++) {
    const pos = i * ratio,
      j = Math.min(c.length - 1, Math.floor(pos))
    out[i] = c[j] + (c[Math.min(c.length - 1, j + 1)] - c[j]) * (pos - j)
  }
  return out
}
