import type { Options } from "../types"
import { applyAudioEffect } from "./audio-fx"
import { audioEffects, effectSuffix } from "./audio-fx-specs"
import { seconds, wavBytes, type PCM } from "./pcm"

const block = 16384

async function compressed(a: PCM, o: Options) {
  const { createMp3Encoder, createOggEncoder } =
    await import("wasm-media-encoders")
  const channels = a.channels.length
  if (channels !== 1 && channels !== 2)
    throw new Error("Choose mono or stereo for MP3 and OGG.")
  const encoder =
    o.format === "MP3" ? await createMp3Encoder() : await createOggEncoder()
  if (encoder.mimeType === "audio/mpeg") {
    const rate = a.rate
    if (rate !== 32000 && rate !== 44100 && rate !== 48000)
      throw new Error("Choose 32, 44.1 or 48 kHz for MP3.")
    const bitrate = Number(o.bitrate)
    if (
      bitrate !== 96 &&
      bitrate !== 128 &&
      bitrate !== 192 &&
      bitrate !== 256 &&
      bitrate !== 320
    )
      throw new Error("Unsupported MP3 bitrate.")
    encoder.configure({
      channels,
      sampleRate: rate,
      outputSampleRate: rate,
      bitrate,
    })
  } else
    encoder.configure({
      channels,
      sampleRate: a.rate,
      vbrQuality: Number(o.quality),
    })
  const parts: BlobPart[] = []
  for (let i = 0; i < a.channels[0].length; i += block) {
    const bytes = encoder.encode(
      a.channels.map((c) => c.subarray(i, i + block)),
    )
    // The next call reuses the encoder's WebAssembly buffer.
    if (bytes.length) parts.push(bytes.slice())
  }
  parts.push(encoder.finalize().slice())
  return new Blob(parts, { type: encoder.mimeType })
}

async function containerAudio(a: PCM, o: Options) {
  const {
    AudioSample,
    AudioSampleSource,
    BufferTarget,
    FlacOutputFormat,
    Mp4OutputFormat,
    Output,
  } = await import("mediabunny")
  const flac = o.format === "FLAC"
  if (flac) (await import("@mediabunny/flac-encoder")).registerFlacEncoder()
  else (await import("@mediabunny/aac-encoder")).registerAacEncoder()
  const target = new BufferTarget()
  const output = new Output({
    format: flac ? new FlacOutputFormat() : new Mp4OutputFormat(),
    target,
  })
  const source = new AudioSampleSource(
    flac
      ? { codec: "flac" }
      : { codec: "aac", bitrate: Number(o.bitrate) * 1000 },
  )
  output.addAudioTrack(source)
  await output.start()
  try {
    for (let i = 0; i < a.channels[0].length; i += block) {
      const n = Math.min(block, a.channels[0].length - i)
      const data = new Float32Array(n * a.channels.length)
      a.channels.forEach((c, j) => data.set(c.subarray(i, i + n), j * n))
      const sample = new AudioSample({
        data,
        format: "f32-planar",
        numberOfChannels: a.channels.length,
        sampleRate: a.rate,
        timestamp: i / a.rate,
      })
      try {
        await source.add(sample)
      } finally {
        sample.close()
      }
    }
    await output.finalize()
  } catch (e) {
    await output.cancel().catch(() => {})
    throw e
  }
  return new Blob([target.buffer!], { type: flac ? "audio/flac" : "audio/mp4" })
}

export async function convertAudio(input: PCM, o: Options) {
  const lossless = o.format === "WAV" || o.format === "FLAC"
  let a = o.effect === audioEffects[7] ? input : applyAudioEffect(input, o)
  if (o.layout === "Mono" || o.layout === "Stereo") {
    if (o.layout === "Stereo" && a.channels.length > 2)
      throw new Error("Choose mono to mix more than two channels.")
    a = applyAudioEffect(a, {
      effect: "Channels",
      channels: o.layout === "Mono" ? "Mix to mono" : "Mono → stereo",
    })
  }
  if (!lossless && a.channels.length > 2)
    throw new Error("Choose mono to mix more than two channels.")
  const rate =
    o.rate === "Original" &&
    !lossless &&
    ![32000, 44100, 48000].includes(a.rate)
      ? "44100"
      : o.rate
  a = applyAudioEffect(a, { effect: audioEffects[7], rate })
  const blob =
    o.format === "WAV"
      ? new Blob([wavBytes(a, String(o.depth))], { type: "audio/wav" })
      : o.format === "MP3" || o.format === "OGG"
        ? await compressed(a, o)
        : await containerAudio(a, o)
  return {
    blob,
    pcm: a,
    duration: seconds(a),
    rate: a.rate,
    channels: a.channels.length,
  }
}
export function convertedName(name: string, o: Options) {
  const ext = String(o.format).toLowerCase()
  const suffix = effectSuffix[audioEffects.indexOf(String(o.effect))]
  const original = name.replace(/\.[^.]+$/, "") || "audio"
  return (
    original +
    (suffix !== "convert" ||
    name.toLowerCase().endsWith("." + ext) ||
    ext === "wav"
      ? "-" + suffix
      : "") +
    "." +
    ext
  )
}
