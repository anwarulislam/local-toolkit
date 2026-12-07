import type { Engine } from "../types"
const rate = 48000,
  tau = 2 * Math.PI
const keys = "123A456B789C*0#D",
  low = [697, 770, 852, 941],
  high = [1209, 1336, 1477, 1633]
export const runMedia: Engine = (_, o, id) => {
  const digits = String(o.digits ?? "")
    .replace(/\s/g, "")
    .toUpperCase()
  if (
    id === "dtmf-generator" &&
    (!digits.length || digits.length > 1000 || /[^0-9A-D*#]/.test(digits))
  )
    throw new Error("Enter 1–1000 valid keypad symbols.")
  const stereo = id === "binaural-beats",
    channels = stereo ? 2 : 1,
    duration =
      id === "dtmf-generator" ? digits.length * 0.2 : Number(o.duration),
    frames = Math.round(rate * duration)
  const buffer = new ArrayBuffer(44 + channels * frames * 2),
    view = new DataView(buffer)
  const label = (offset: number, word: string) => {
    for (let i = 0; i < word.length; i++)
      view.setUint8(offset + i, word.charCodeAt(i))
  }
  label(0, "RIFF")
  view.setUint32(4, buffer.byteLength - 8, true)
  label(8, "WAVE")
  label(12, "fmt ")
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, channels, true)
  view.setUint32(24, rate, true)
  view.setUint32(28, rate * channels * 2, true)
  view.setUint16(32, channels * 2, true)
  view.setUint16(34, 16, true)
  label(36, "data")
  view.setUint32(40, buffer.byteLength - 44, true)
  let seed = Number(o.seed),
    brown = 0
  const pink = new Float64Array(12)
  let sum = 0
  const freq = Number(o.frequency),
    offset = Number(o.offset),
    start = Number(o.start),
    end = Number(o.end),
    beat = 60 / Number(o.tempo),
    volume = Number(o.volume) / 100
  const random = () => {
    seed = (seed * 16807) % 2147483647
    return (2 * seed) / 2147483647 - 1
  }
  for (let i = 0; i < frames; i++) {
    const t = i / rate
    let x = 0,
      y = 0
    switch (id) {
      case "tone-generator": {
        const phase = (t * freq) % 1
        x =
          o.wave === "Square"
            ? phase < 0.5
              ? 1
              : -1
            : o.wave === "Sawtooth"
              ? 2 * phase - 1
              : o.wave === "Triangle"
                ? 1 - 4 * Math.abs(phase - 0.5)
                : Math.sin(tau * phase)
        break
      }
      case "binaural-beats":
        x = Math.sin(tau * t * freq)
        y = Math.sin(tau * t * (freq + offset))
        break
      case "frequency-sweep":
        x = Math.sin(
          tau * (start * t + ((end - start) * t * t) / (2 * duration)),
        )
        break
      case "dtmf-generator": {
        const pos = Math.floor(i / 9600),
          within = (i % 9600) / rate,
          k = keys.indexOf(digits[pos])
        if (within < 0.15)
          x =
            0.5 *
            (Math.sin(tau * low[Math.floor(k / 4)] * within) +
              Math.sin(tau * high[k % 4] * within)) *
            Math.min(1, within / 0.004, (0.15 - within) / 0.004)
        break
      }
      case "metronome": {
        const n = Math.floor(t / beat),
          age = t - n * beat
        if (age < 0.06)
          x =
            Math.sin(tau * (n % Number(o.beats) === 0 ? 1400 : 900) * age) *
            Math.exp(-80 * age)
        break
      }
      case "noise-generator": {
        const v = random()
        if (o.color === "Brown") {
          brown = (brown + 0.02 * v) / 1.02
          x = 3.5 * brown
        } else if (o.color === "Pink") {
          const row = 31 - Math.clz32((i + 1) & -(i + 1))
          if (row < pink.length) {
            sum -= pink[row]
            pink[row] = random()
            sum += pink[row]
          }
          x = (sum + v) / 4
        } else x = v
        break
      }
    }
    const gain = 32767 * volume * Math.min(1, i / 240, (frames - i - 1) / 240)
    const cursor = 44 + 2 * i * channels
    view.setInt16(cursor, Math.round(gain * Math.max(-1, Math.min(1, x))), true)
    if (stereo) view.setInt16(cursor + 2, Math.round(gain * y), true)
  }
  return {
    value: new Blob([buffer], { type: "audio/wav" }),
    mime: "audio/wav",
    filename: id + ".wav",
    metrics: { "Sample rate (Hz)": rate, Channels: channels, Frames: frames },
  }
}
