import { expect, test } from "bun:test"
import { spectrum, measurements } from "../src/core/engines/audio-analysis"
test("FFT finds the tone on both axes at all three resolutions", () => {
  const a = {
    rate: 44100,
    channels: [
      Float32Array.from(
        { length: 44100 },
        (_, i) => 0.125 * Math.sin((i * 2 * Math.PI * 440) / 44100),
      ),
    ],
  }
  for (const scale of ["Linear", "Logarithmic"])
    for (const resolution of ["Fast", "Balanced", "Fine"]) {
      const { pixels, strongest } = spectrum(a, 40, 70, {
        scale,
        resolution,
        floor: -90,
      })
      expect(Math.abs(strongest - 440)).toBeLessThan(3)
      expect(pixels.length).toBe(4 * 40 * 70)
    }
  const m = measurements(a, 88244, "wav")
  expect(m.Peak).toBe("-18.1 dBFS")
  expect(m["RMS loudness"]).toBe("-21.1 dBFS")
  expect(m["Avg. bitrate"]).toBe("706 kbps")
})
