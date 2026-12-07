import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
import { wavBytes } from "../src/core/engines/pcm"
import { analysisIds } from "../src/core/engines/audio-analysis-specs"
export async function checkAudioAnalysis(browser: Browser, url: URL) {
  const p = await browser.newPage(),
    tone = {
      name: "tone.wav",
      mimeType: "audio/wav",
      buffer: Buffer.from(
        wavBytes(
          {
            rate: 44100,
            channels: [
              Float32Array.from(
                { length: 44100 },
                (_, i) => 0.125 * Math.sin((2 * Math.PI * 440 * i) / 44100),
              ),
            ],
          },
          "16-bit",
        ),
      ),
    }
  try {
    for (const id of analysisIds) {
      await p.goto(new URL("/tools/" + id + "/", url).href)
      await p.getByLabel("Open local audio").setInputFiles(tone)
      const spec = id === "audio-spectrogram"
      if (spec) {
        await p.getByRole("button", { name: "Linear", exact: true }).click()
        await p.getByRole("button", { name: "Fine", exact: true }).click()
        await p.getByText(/strongest frequency ≈ 44[01] Hz/).waitFor()
      } else {
        await p.getByText("-21.1 dBFS").waitFor()
        if (id === "audio-waveform")
          await p.getByLabel("Background hex value").fill("#fedcba")
      }
      const ready = p.waitForEvent("download")
      await p
        .getByRole("button", {
          name: spec ? "PNG" : "Waveform PNG",
          exact: true,
        })
        .click()
      const d = await ready,
        buf = await Bun.file((await d.path())!).bytes(),
        v = new DataView(buf.buffer, buf.byteOffset)
      assert.equal(v.getUint32(16), spec ? 1200 : 2000)
      assert.equal(v.getUint32(20), spec ? 420 : 400)
    }
  } finally {
    await p.close()
  }
}
