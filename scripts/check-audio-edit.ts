import assert from "node:assert/strict"
import type { Browser } from "playwright-core"
import { wavBytes, readWav } from "../src/core/engines/pcm"
import { selectionIds } from "../src/core/engines/audio-edit-specs"
export async function checkAudioEdit(browser: Browser, url: URL) {
  const p = await browser.newPage(),
    tone = {
      name: "clip.wav",
      mimeType: "audio/wav",
      buffer: Buffer.from(
        wavBytes(
          { rate: 8000, channels: [new Float32Array(8000).fill(0.4)] },
          "16-bit",
        ),
      ),
    }
  async function save() {
    const dl = p.waitForEvent("download")
    await p.getByRole("button", { name: "Save WAV" }).click()
    return readWav(await Bun.file((await (await dl).path())!).bytes())!
  }
  try {
    for (const id of selectionIds) {
      await p.goto(new URL("/tools/" + id + "/", url).href)
      await p
        .getByLabel("Open local audio")
        .setInputFiles(
          id === "extract-audio" ? "tests/fixtures/audio-track.mp4" : tone,
        )
      await p.getByLabel("Start (s)", { exact: true }).fill(".25")
      await p.getByLabel("Start (s)", { exact: true }).press("Enter")
      await p.getByLabel("Fade in", { exact: true }).fill(".1")
      const a = await save()
      if (id === "extract-audio") {
        assert.equal(a.rate, 32000)
        assert.ok(Math.abs(a.channels[0].length - 24000) <= 1024)
        assert.ok(a.channels[0].some((v) => Math.abs(v) > 0.06))
      } else assert.equal(a.channels[0].length, 6000)
      assert.equal(a.channels[0][0], 0)
      if (id !== "extract-audio") assert.ok(a.channels[0][1000] > 0.39)
    }
    await p.goto(new URL("/tools/audio-joiner/", url).href)
    await p
      .getByLabel("Open audio clips")
      .setInputFiles([tone, { ...tone, name: "second.wav" }])
    assert.equal((await save()).channels[0].length, 20000)
    await p.getByRole("button", { name: "Crossfade", exact: true }).click()
    assert.equal((await save()).channels[0].length, 12000)
    await p.getByLabel("Move second.wav up").click()
    assert.match(
      await p.locator(".audio-queue li").first().innerText(),
      /second.wav/,
    )
  } finally {
    await p.close()
  }
}
