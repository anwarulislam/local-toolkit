import { test, expect } from "bun:test"
import { editSelection, joinAudio } from "../src/core/engines/audio-edit"
import { wavBytes, readWav } from "../src/core/engines/pcm"
import { runTool } from "../src/core"
const a = { rate: 8000, channels: [new Float32Array(8000).fill(0.5)] }
test("selection uses sample boundaries, linear fades and decibel gain", async () => {
  const edited = editSelection(a, 0.25, 0.75, 0.1, 0.1, -6).channels[0]
  expect(edited.length).toBe(4000)
  expect(edited[0]).toBe(0)
  expect(edited.at(-1)).toBe(0)
  expect(edited[400]).toBeCloseTo(0.5 * 0.5 * 10 ** (-6 / 20), 5)
  const f = new File([wavBytes(a, "16-bit")], "tone.wav")
  for (const id of [
    "audio-trimmer",
    "audio-fade",
    "audio-volume",
    "extract-audio",
  ]) {
    const result = await runTool(id, f, { start: 0.25, end: 0.75 })
    expect(result.filename).toBe("tone-trim.wav")
    expect(
      readWav(await (result.value as Blob).bytes())!.channels[0].length,
    ).toBe(4000)
  }
})
test("joining clips resamples and maps channels before a gap or crossfade", () => {
  const b = {
      rate: 16000,
      channels: [
        new Float32Array(16000).fill(-0.5),
        new Float32Array(16000).fill(0.25),
      ],
    },
    gap = joinAudio([a, b], "Silence gap", 0.5),
    fade = joinAudio([a, b], "Crossfade", 0.5)
  expect(gap.channels[1].length).toBe(20000)
  expect(gap.channels[1][11999]).toBe(0)
  expect(gap.channels[1][12000]).toBe(0.25)
  expect(fade.channels[0].length).toBe(12000)
  expect(Math.abs(fade.channels[0][6000])).toBeLessThan(0.001)
})
