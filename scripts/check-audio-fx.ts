import assert from "node:assert/strict"
import type { Browser } from "playwright-core"
import { wavBytes, readWav } from "../src/core/engines/pcm"
import { effectIds } from "../src/core/engines/audio-fx-specs"
export async function checkAudioFx(browser: Browser, url: URL) {
  const p = await browser.newPage(),
    a = {
      rate: 44100,
      channels: [
        Float32Array.from(
          { length: 44100 },
          (_, i) => 0.4 * Math.sin((2 * Math.PI * 440 * i) / 44100),
        ),
      ],
    },
    buffer = Buffer.from(wavBytes(a, "16-bit"))
  try {
    for (const id of effectIds) {
      await p.goto(new URL("/tools/" + id + "/", url).href)
      await p
        .getByLabel("Open local audio")
        .setInputFiles({ buffer, name: "test.wav", mimeType: "audio/wav" })
      await p.getByRole("button", { name: "24-bit", exact: true }).click()
      if (id === "stereo-to-mono")
        await p
          .getByRole("button", { name: "Mono → stereo", exact: true })
          .click()
      if (id === "audio-speed")
        await p
          .getByLabel("Speed (pitch changes too)", { exact: true })
          .fill("1.35")
      const dl = p.waitForEvent("download")
      await p.getByRole("button", { name: "Save WAV", exact: true }).click()
      const artifact = await dl,
        raw = await Bun.file((await artifact.path())!).bytes(),
        w = readWav(raw)!
      assert.equal(
        new DataView(raw.buffer, raw.byteOffset).getUint16(34, true),
        24,
      )
      assert.equal(w.channels.length, id === "stereo-to-mono" ? 2 : 1)
      if (id === "audio-speed")
        assert.equal(w.channels[0].length, Math.round(44100 / 1.35))
      if (id === "audio-tempo") assert.equal(w.channels[0].length, 35280)
    }
  } finally {
    await p.close()
  }
}
