import type { Engine } from "../types"
import {
  decodeAudio,
  seconds,
  wavBytes,
  guardSamples,
  interpolate,
  type PCM,
} from "./pcm"
export function editSelection(
  a: PCM,
  start: number,
  end: number,
  fadeIn: number,
  fadeOut: number,
  volume: number,
): PCM {
  if (start < 0 || start >= end || end > seconds(a) + 0.001)
    throw new Error("Choose an end time after the start and within the clip.")
  const first = Math.round(start * a.rate),
    last = Math.min(a.channels[0].length, Math.round(end * a.rate)),
    n = last - first
  guardSamples(n, a.channels.length)
  const up = Math.min(Math.round(fadeIn * a.rate), n / 2),
    down = Math.min(Math.round(fadeOut * a.rate), n / 2),
    gain = 10 ** (volume / 20)
  return {
    rate: a.rate,
    channels: a.channels.map((c) =>
      c
        .subarray(first, last)
        .map(
          (v, i) =>
            v *
            gain *
            Math.min(1, up ? i / up : 1, down ? (n - 1 - i) / down : 1),
        ),
    ),
  }
}
export function joinAudio(clips: PCM[], mode: string, gap: number): PCM {
  if (!clips.length) throw new Error("Choose audio to join.")
  const rate = clips[0].rate,
    ch = Math.max(...clips.map((a) => a.channels.length)),
    lens = clips.map((a) => Math.max(1, Math.round(seconds(a) * rate))),
    cross = mode === "Crossfade",
    over = Math.round(gap * rate)
  let total = lens[0]
  const offsets = [0],
    blends = [0]
  for (let i = 1; i < clips.length; i++) {
    const fade = cross ? Math.min(lens[i - 1], lens[i], over) : 0
    offsets.push(total + (cross ? -fade : over))
    blends.push(fade)
    total = offsets[i] + lens[i]
  }
  guardSamples(total, ch)
  const channels = Array.from({ length: ch }, () => new Float32Array(total))
  clips.forEach((a, j) => {
    channels.forEach((out, k) => {
      const c = a.channels[Math.min(k, a.channels.length - 1)],
        data = lens[j] === c.length ? c : interpolate(c, lens[j]),
        off = offsets[j],
        fade = blends[j]
      for (let i = 0; i < fade; i++) {
        const w = (i + 1) / (fade + 1)
        out[off + i] = out[off + i] * (1 - w) + data[i] * w
      }
      out.set(data.subarray(fade), off + fade)
    })
  })
  return { rate, channels }
}
export function wavResult(a: PCM, filename: string) {
  const value = new Blob([wavBytes(a, "16-bit")], { type: "audio/wav" })
  return {
    value,
    filename,
    mime: value.type,
    metrics: {
      Duration: seconds(a),
      "Sample rate": a.rate,
      Channels: a.channels.length,
    },
  }
}
export const runAudioEdit: Engine = async (input, o, id) => {
  if (id === "audio-joiner") {
    const clips: PCM[] = []
    for (const f of input as Blob[]) clips.push(await decodeAudio(f))
    return wavResult(
      joinAudio(clips, String(o.mode), Number(o.gap)),
      "joined.wav",
    )
  }
  const f = input as File,
    a = await decodeAudio(f)
  return wavResult(
    editSelection(
      a,
      Number(o.start),
      Number(o.end) || seconds(a),
      Number(o.fadeIn),
      Number(o.fadeOut),
      Number(o.volume),
    ),
    (f.name || "audio").replace(/\.[^.]+$/, "") + "-trim.wav",
  )
}
