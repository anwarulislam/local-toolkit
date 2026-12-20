import { SoundTouch, SimpleFilter } from "soundtouchjs"
import { audioEffects, effectSuffix, convertedName } from "./audio-fx-specs"
import {
  decodeAudio,
  guardSamples,
  interpolate,
  wavBytes,
  audioLevel,
  seconds,
  type PCM,
} from "./pcm"
import type { Engine, Options } from "../types"
function stretch(a: PCM, tempo: number, pitch: number) {
  const n = Math.max(1, Math.round(a.channels[0].length / tempo))
  guardSamples(n, a.channels.length)
  const out = a.channels.map(() => new Float32Array(n))
  for (let channel = 0; channel < a.channels.length; channel += 2) {
    const l = a.channels[channel],
      r = a.channels[channel + 1] || l,
      pipe = new SoundTouch()
    pipe.stretch.setParameters(a.rate, 0, 0, 8)
    pipe.tempo = tempo
    pipe.pitchSemitones = pitch
    // SoundTouch needs a zero-padded tail to flush the last analysis window.
    const source = {
      extract: (buf: Float32Array, count: number, pos: number) => {
        const size = Math.max(0, Math.min(count, l.length + 32768 - pos))
        for (let i = 0; i < size; i++) {
          buf[i * 2] = l[i + pos] || 0
          buf[i * 2 + 1] = r[i + pos] || 0
        }
        return size
      },
    }
    const f = new SimpleFilter(source, pipe),
      temp = new Float32Array(8192)
    for (let i = 0; i < n;) {
      const count = f.extract(temp, Math.min(4096, n - i))
      if (!count) break
      for (let j = 0; j < count; j++) {
        out[channel][i + j] = temp[2 * j]
        if (out[channel + 1]) out[channel + 1][i + j] = temp[2 * j + 1]
      }
      i += count
    }
  }
  return out
}
export function applyAudioEffect(a: PCM, o: Options): PCM {
  const { channels: c, rate } = a,
    n = c[0].length,
    e = audioEffects.indexOf(String(o.effect))
  if (e === 0 || e === 7) {
    const hz = e === 7 && o.rate !== "Original" ? Number(o.rate) : rate,
      len = Math.max(
        1,
        Math.round(n * (e === 7 ? hz / rate : 1 / Number(o.speed))),
      )
    guardSamples(len, c.length)
    return {
      rate: hz,
      channels: len === n ? c : c.map((v) => interpolate(v, len)),
    }
  }
  if (e === 1 || e === 2)
    return {
      rate,
      channels: stretch(
        a,
        e === 1 ? Number(o.tempo) : 1,
        e === 2 ? Number(o.pitch) : 0,
      ),
    }
  if (e === 3) return { rate, channels: c.map((v) => v.slice().reverse()) }
  if (e === 4) {
    const { peak } = audioLevel(a),
      z = peak ? 10 ** (Number(o.peak) / 20) / peak : 1
    return { rate, channels: c.map((v) => v.map((x) => x * z)) }
  }
  if (e === 6) {
    const mode = o.channels
    if (mode === "Mono → stereo") guardSamples(n, 2)
    return {
      rate,
      channels:
        mode === "Mono → stereo"
          ? [c[0], c[1] || c[0]]
          : mode === "Swap L/R"
            ? c[1]
              ? [c[1], c[0], ...c.slice(2)]
              : c
            : mode === "Right only"
              ? [c[1] || c[0]]
              : mode === "Left only"
                ? [c[0]]
                : [
                    Float32Array.from(
                      { length: n },
                      (_, i) => c.reduce((s, v) => s + v[i], 0) / c.length,
                    ),
                  ],
    }
  }
  const threshold = 10 ** (Number(o.floor) / 20),
    keep = Math.round(Number(o.pause) * rate),
    segments: [number, number][] = []
  let from = 0
  for (let i = 0; i < n;) {
    if (c.some((v) => Math.abs(v[i]) > threshold)) {
      i++
      continue
    }
    const start = i
    while (i < n && c.every((v) => Math.abs(v[i]) <= threshold)) i++
    const edge = start === 0 || i === n
    if (edge || (!o.edges && i - start > keep)) {
      const end = edge ? start : start + keep
      if (end > from) segments.push([from, end])
      from = i
    }
  }
  if (from < n) segments.push([from, n])
  const len = Math.max(
    1,
    segments.reduce((s, [a, b]) => s + b - a, 0),
  )
  return {
    rate,
    channels: c.map((v) => {
      const out = new Float32Array(len)
      let p = 0
      for (const [s, e] of segments) {
        out.set(v.subarray(s, e), p)
        p += e - s
      }
      return out
    }),
  }
}
export const runAudioFx: Engine = async (input, o) => {
  if (o.format) {
    const { convertAudio } = await import("./audio-convert")
    const file = input as File
    const { blob, duration, rate, channels } = await convertAudio(
      await decodeAudio(file),
      o,
    )
    return {
      value: blob,
      mime: blob.type,
      filename: convertedName(file.name || "audio", o),
      metrics: {
        Duration: duration,
        "Sample rate": rate,
        Channels: channels,
        "Output bytes": blob.size,
      },
    }
  }
  const file = input as Blob,
    a = applyAudioEffect(await decodeAudio(file), o),
    value = new Blob([wavBytes(a, String(o.depth))], { type: "audio/wav" })
  return {
    value,
    mime: value.type,
    filename:
      ((file as File).name || "audio").replace(/\.[^.]+$/, "") +
      "-" +
      effectSuffix[audioEffects.indexOf(String(o.effect))] +
      ".wav",
    metrics: {
      Duration: seconds(a),
      "Sample rate": a.rate,
      Channels: a.channels.length,
      "Output bytes": value.size,
    },
  }
}
