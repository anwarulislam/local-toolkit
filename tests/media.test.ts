import { test, expect } from "bun:test"
import { runTool } from "../src/core"
import { mediaSpecs } from "../src/core/engines/media-specs"
test("all generators export a correctly sized little-endian PCM WAV", async () => {
  for (const { id } of mediaSpecs) {
    const result = await runTool(
      id,
      "",
      id === "dtmf-generator" ? { digits: "1A#" } : { duration: 1 },
    )
    const b = await (result.value as Blob).arrayBuffer(),
      v = new DataView(b)
    expect(new TextDecoder().decode(b.slice(0, 4))).toBe("RIFF")
    expect(v.getUint32(4, true)).toBe(b.byteLength - 8)
    expect(v.getUint32(24, true)).toBe(48000)
    expect(v.getUint32(40, true)).toBe(b.byteLength - 44)
    expect(b.byteLength).toBe(
      44 +
        (id === "dtmf-generator" ? 28800 : 48000) *
          (id === "binaural-beats" ? 4 : 2),
    )
    expect(v.getInt16(44, true)).toBe(0)
  }
})
test("stereo carriers have their declared frequencies and seeded noise is reproducible", async () => {
  const out = await runTool("binaural-beats", "", {
      frequency: 440,
      offset: 10,
      duration: 1,
    }),
    v = new DataView(await (out.value as Blob).arrayBuffer())
  for (let ch = 0; ch < 2; ch++) {
    let rises = 0
    for (let n = 1; n < 48000; n++)
      if (
        v.getInt16(44 + (n - 1) * 4 + 2 * ch, true) <= 0 &&
        v.getInt16(44 + n * 4 + 2 * ch, true) > 0
      )
        rises++
    expect(rises).toBe(ch ? 450 : 440)
  }
  for (const color of ["White", "Pink", "Brown"]) {
    const render = async (seed: number) =>
      Bun.CryptoHasher.hash(
        "sha256",
        await (
          (
            await runTool("noise-generator", "", { color, seed, duration: 1 })
          ).value as Blob
        ).arrayBuffer(),
        "hex",
      )
    expect(await render(1)).toBe(await render(1))
    expect(await render(1)).not.toBe(await render(2))
  }
  await expect(
    runTool("dtmf-generator", "", { digits: "XYZ" }),
  ).rejects.toThrow("keypad")
})
