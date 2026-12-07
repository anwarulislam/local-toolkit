import FFT from "fft.js"
import { audioLevel, seconds, audioClock, decodeAudio, type PCM } from "./pcm"
import type { Engine, Options } from "../types"
const db = (x: number) => (x ? 20 * Math.log10(x) : -Infinity)
export function measurements(a: PCM, size: number, format: string) {
  const { peak, rms } = audioLevel(a),
    level = (v: number) => (v ? db(v).toFixed(1) + " dBFS" : "−∞ dBFS")
  return {
    Duration: audioClock(seconds(a)),
    Format: format.toUpperCase(),
    "Sample rate": (a.rate / 1000).toFixed(1) + " kHz",
    Channels:
      a.channels.length === 1
        ? "Mono"
        : a.channels.length === 2
          ? "Stereo"
          : String(a.channels.length),
    "Avg. bitrate": Math.round((size * 8) / seconds(a) / 1000) + " kbps",
    Size:
      size >= 1048576
        ? (size / 1048576).toFixed(1) + " MB"
        : (size / 1024).toFixed(1) + " KB",
    Peak: level(peak),
    "RMS loudness": level(rms),
  }
}
export function spectrum(a: PCM, width: number, height: number, o: Options) {
  const n =
      o.resolution === "Fast" ? 1024 : o.resolution === "Fine" ? 4096 : 2048,
    fft = new FFT(n),
    window = Float64Array.from(
      { length: n },
      (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1)),
    ),
    frame = new Float64Array(n),
    out = fft.createComplexArray(),
    sums = new Float64Array(n / 2),
    ny = a.rate / 2,
    log = o.scale !== "Linear",
    floor = Number(o.floor),
    colors = [
      [10, 10, 18],
      [63, 20, 115],
      [169, 37, 123],
      [252, 103, 94],
      [255, 218, 72],
    ],
    map = new Uint8ClampedArray(256 * 4),
    bins = Float64Array.from({ length: height }, (_, i) => {
      const k = 1 - i / (height - 1)
      return ((log ? 20 * (ny / 20) ** k : ny * k) * n) / a.rate
    }),
    pixels = new Uint8ClampedArray(width * height * 4),
    mag = new Float64Array(n / 2 + 1)
  for (let i = 0; i < 256; i++) {
    const v = (i / 255) * (colors.length - 1),
      lo = Math.min(colors.length - 2, Math.floor(v)),
      t = v - lo
    for (let k = 0; k < 3; k++)
      map[4 * i + k] = Math.round(
        colors[lo][k] * (1 - t) + colors[lo + 1][k] * t,
      )
    map[4 * i + 3] = 255
  }
  const len = a.channels[0].length
  // Analyze at most one window per output column, reusing it for short clips.
  const frames = Math.min(width, Math.max(1, Math.ceil(len / (n / 4))))
  for (let j = 0; j < frames; j++) {
    const center = Math.floor(((j + 0.5) * len) / frames)
    for (let i = 0; i < n; i++) {
      const ind = center + i - n / 2
      let s = 0
      for (const c of a.channels) s += c[ind] || 0
      frame[i] = (s / a.channels.length) * window[i]
    }
    fft.realTransform(out, frame)
    for (let i = 0; i <= n / 2; i++) {
      mag[i] = (Math.hypot(out[i * 2], out[i * 2 + 1]) * 4) / n
      if (i < sums.length) sums[i] += mag[i] * mag[i]
    }
    const x1 = Math.floor((j * width) / frames),
      x2 = Math.floor(((j + 1) * width) / frames)
    for (let y = 0; y < height; y++) {
      const bin = Math.min(n / 2, bins[y]),
        i = Math.floor(bin),
        v = mag[i] + (mag[Math.min(i + 1, n / 2)] - mag[i]) * (bin - i),
        q =
          4 *
          Math.round(255 * Math.min(1, Math.max(0, (db(v) - floor) / -floor)))
      for (let x = x1; x < x2; x++) {
        const p = 4 * (y * width + x)
        pixels[p] = map[q]
        pixels[p + 1] = map[q + 1]
        pixels[p + 2] = map[q + 2]
        pixels[p + 3] = 255
      }
    }
  }
  let best = 0
  for (let i = 1; i < sums.length; i++) if (sums[i] > sums[best]) best = i
  let delta = 0
  if (best > 0 && best < sums.length - 1) {
    const [l, c, r] = [sums[best - 1], sums[best], sums[best + 1]].map((x) =>
      Math.log(x + 1e-24),
    )
    if (l + r !== 2 * c) delta = (0.5 * (l - r)) / (l - 2 * c + r)
  }
  return { pixels, strongest: Math.round(((best + delta) * a.rate) / n) }
}
export async function renderPlot(a: PCM, id: string, o: Options) {
  const spec = id === "audio-spectrogram",
    w = spec ? 1200 : 2000,
    h = spec ? 420 : 400,
    canvas = new OffscreenCanvas(w, h),
    x = canvas.getContext("2d")
  if (!x) throw new Error("Canvas unavailable.")
  let strongest = 0
  if (spec) {
    const s = spectrum(a, w, h, o)
    strongest = s.strongest
    const data = x.createImageData(w, h)
    data.data.set(s.pixels)
    x.putImageData(data, 0, 0)
  } else {
    const fg = String(o.color || "#111111"),
      bg = String(o.background || "#ffffff")
    if (![fg, bg].every((v) => /^#[a-f\d]{6}$/i.test(v)))
      throw new Error("Enter a six-digit hex color.")
    x.fillStyle = bg
    x.fillRect(0, 0, w, h)
    x.fillStyle = fg
    const len = a.channels[0].length
    for (let i = 0; i < w; i++) {
      const first = Math.floor((i * len) / w),
        last = Math.max(first + 1, Math.floor(((i + 1) * len) / w))
      let low = 0,
        high = 0
      for (const c of a.channels)
        for (let j = first; j < last; j++) {
          low = Math.min(low, c[j])
          high = Math.max(high, c[j])
        }
      x.fillRect(
        i,
        h / 2 - high * h * 0.48,
        1,
        Math.max(1, (high - low) * h * 0.48),
      )
    }
  }
  return { blob: await canvas.convertToBlob({ type: "image/png" }), strongest }
}
export const runAudioAnalysis: Engine = async (input, o, id) => {
  const f = input as File,
    a = await decodeAudio(f),
    { blob, strongest } = await renderPlot(a, id, o),
    name = f.name || "audio",
    metrics: Record<string, string | number> = measurements(
      a,
      f.size,
      name.split(".").pop() || "Audio",
    )
  if (id === "audio-spectrogram")
    metrics["Strongest frequency (Hz)"] = strongest
  return {
    value: blob,
    mime: blob.type,
    filename:
      name.replace(/\.[^.]+$/, "") +
      (id === "audio-spectrogram" ? "-spectrogram.png" : "-waveform.png"),
    metrics,
  }
}
