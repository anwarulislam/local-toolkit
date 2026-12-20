import { expect, test } from "bun:test"
import { readWav, wavBytes, audioLevel } from "../src/core/engines/pcm"
import { applyAudioEffect } from "../src/core/engines/audio-fx"
import { describeTool, runTool } from "../src/core"
const rate = 44100,
  tone = Float32Array.from(
    { length: rate },
    (_, i) => 0.25 * Math.sin((2 * Math.PI * 440 * i) / rate),
  ),
  a = { rate, channels: [tone] },
  defaults = Object.fromEntries(
    describeTool("audio-speed").fields.map((f) => [f.key, f.initial]),
  )
function frequency(c: Float32Array, hz: number) {
  let n = 0
  const s = Math.floor(c.length / 4),
    e = Math.floor((c.length * 3) / 4)
  for (let i = s + 1; i < e; i++) if (c[i - 1] <= 0 && c[i] > 0) n++
  return (n * hz) / (e - s)
}
test("PCM WAV sample depths, resampling, reversing and normalization", async () => {
  for (const depth of ["16-bit", "24-bit", "32-bit float"]) {
    const bytes = wavBytes(a, depth),
      r = readWav(bytes)!
    expect(r.channels[0][125]).toBeCloseTo(tone[125], 4)
    expect(r.rate).toBe(rate)
  }
  const f = new File([wavBytes(a, "16-bit")], "tone.wav"),
    r = await runTool("reverse-audio", f, { depth: "24-bit" }),
    w = readWav(new Uint8Array(await (r.value as Blob).arrayBuffer()))!
  expect(r.filename).toBe("tone-reverse.wav")
  expect(w.channels[0][0]).toBeCloseTo(tone[tone.length - 1], 4)
  expect(
    audioLevel(
      applyAudioEffect(a, { ...defaults, effect: "Normalize", peak: -6 }),
    ).peak,
  ).toBeCloseTo(10 ** (-6 / 20), 5)
  const hz = applyAudioEffect(a, {
    ...defaults,
    effect: "Convert / resample",
    rate: "22050",
  })
  expect(hz.channels[0].length).toBe(22050)
})
test("tempo preserves pitch, pitch preserves length, and speed changes both", () => {
  const fx = (effect: string) =>
      applyAudioEffect(a, {
        ...defaults,
        effect,
        tempo: 2,
        speed: 2,
        pitch: 12,
      }).channels[0],
    tempo = fx("Tempo (keep pitch)"),
    pitch = fx("Pitch"),
    speed = fx("Speed")
  expect(tempo.length).toBe(rate / 2)
  expect(Math.abs(frequency(tempo, rate) - 440)).toBeLessThan(10)
  expect(pitch.length).toBe(rate)
  expect(Math.abs(frequency(pitch, rate) - 880)).toBeLessThan(15)
  expect(speed.length).toBe(rate / 2)
  expect(Math.abs(frequency(speed, rate) - 880)).toBeLessThan(10)
})
test("channel conversion and removal of leading, trailing and interior silence", () => {
  const c = new Float32Array(3000)
  c.fill(0.5, 200, 600)
  c.fill(-0.5, 2100, 2300)
  const a = { rate: 1000, channels: [c] }
  const v = applyAudioEffect(a, {
    ...defaults,
    effect: "Remove silence",
    pause: 0.2,
  })
  expect(v.channels[0].length).toBe(800)
  expect(
    applyAudioEffect(a, { ...defaults, effect: "Remove silence", edges: true })
      .channels[0].length,
  ).toBe(2100)
  expect(
    applyAudioEffect(a, {
      ...defaults,
      effect: "Channels",
      channels: "Mono → stereo",
    }).channels.length,
  ).toBe(2)
})

test("audio converter exports playable containers at the selected rate and layout", async () => {
  const { parseBuffer } = await import("music-metadata")
  const file = new File([wavBytes(a, "16-bit")], "tone.wav")
  for (const format of ["MP3", "OGG", "M4A", "FLAC", "WAV"]) {
    const result = await runTool("audio-converter", file, {
      format,
      rate: "48000",
      layout: "Stereo",
    })
    const blob = result.value as Blob
    expect(result.filename).toBe(
      format === "WAV" ? "tone-convert.wav" : "tone." + format.toLowerCase(),
    )
    const { format: meta } = await parseBuffer(
      new Uint8Array(await blob.arrayBuffer()),
      blob.type,
      { duration: true },
    )
    expect(meta.numberOfChannels).toBe(2)
    expect(meta.sampleRate).toBe(48000)
    expect(Math.abs(meta.duration! - 1)).toBeLessThan(0.1)
  }
})
