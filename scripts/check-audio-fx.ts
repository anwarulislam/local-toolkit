import { unzipSync } from "fflate"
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
      await p.waitForLoadState("networkidle")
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
    await p.goto(new URL("/tools/wav-to-mp3/", url).href)
    await p.waitForLoadState("networkidle")
    const file = { buffer, name: "tone.wav", mimeType: "audio/wav" }
    const button = (name: string) =>
      p.getByRole("button", { name, exact: true })
    const download = async (name: string) => {
      const pending = p.waitForEvent("download")
      await button(name).click()
      const result = await pending
      return {
        name: result.suggestedFilename(),
        bytes: await Bun.file((await result.path())!).bytes(),
      }
    }
    await p.getByLabel("Open local audio").setInputFiles([file, file])
    const mp3 = await download("Save MP3")
    assert.equal(mp3.name, "tone.mp3")
    await button("Play").click()
    await button("Pause").click()
    await p
      .locator("main section")
      .first()
      .getByText("Original", { exact: true })
      .click()
    await p.getByRole("heading", { name: "tone.wav" }).waitFor()
    await button("Converted").click()
    const archive = await download("Download all (ZIP)")
    const files = unzipSync(archive.bytes)
    assert.deepEqual(Object.keys(files), ["tone.mp3", "tone (2).mp3"])
    assert.deepEqual(files["tone.mp3"], mp3.bytes)
    assert(!(await p.locator("main").innerText()).includes("[object Blob]"))
    await p.getByLabel("Remove tone.wav").last().click()
    for (const format of ["OGG", "FLAC", "M4A"]) {
      await button(format).click()
      const result = await download("Save " + format)
      assert.equal(result.name, "tone." + format.toLowerCase())
      const { parseBuffer } = await import("music-metadata")
      const info = await parseBuffer(result.bytes)
      assert.equal(info.format.sampleRate, 44100)
      assert.equal(info.format.numberOfChannels, 1)
    }
    await p.setViewportSize({ width: 375, height: 810 })
    await p.goto(new URL("/tools/mp3-to-wav/", url).href)
    await p.waitForLoadState("networkidle")
    await p.getByLabel("Open local audio").setInputFiles({
      buffer: Buffer.from(mp3.bytes),
      name: mp3.name,
      mimeType: "audio/mpeg",
    })
    const roundtrip = readWav((await download("Save WAV")).bytes)!
    assert.equal(roundtrip.rate, 44100)
    assert(Math.abs(roundtrip.channels[0].length - 44100) < 4410)
    assert(roundtrip.channels[0].some((v) => v > 0.2))
    assert(
      await p
        .locator("main")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    )
  } finally {
    await p.close()
  }
}
