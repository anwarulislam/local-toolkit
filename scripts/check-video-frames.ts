import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
import { unzipSync } from "fflate"
import { frameIds } from "../src/core/engines/video-frames-specs"
export async function checkVideoFrames(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    for (const id of frameIds) {
      await p.goto(new URL("/tools/" + id + "/", url).href)
      await p
        .getByLabel("Open local video")
        .setInputFiles("tests/fixtures/audio-track.mp4")
      await p.getByRole("button", { name: "PNG", exact: true }).click()
      if (id === "video-frames")
        await p
          .getByRole("button", { name: "Many frames", exact: true })
          .click()
      const btn =
          id === "video-inspector"
            ? "Save current frame"
            : id === "video-frames"
              ? "Extract 12 frames"
              : "Make thumbnail sheet",
        down = p.waitForEvent("download")
      await p.getByRole("button", { name: btn }).click()
      const d = await down,
        buf = await Bun.file((await d.path())!).bytes()
      if (id === "video-frames") {
        const files = Object.keys(unzipSync(buf))
        assert.equal(files.length, 12)
        assert.equal(files[0], "audio-track-001-0.04s.png")
      } else {
        const v = new DataView(buf.buffer, buf.byteOffset)
        assert.equal(v.getUint32(16), id === "video-inspector" ? 16 : 104)
        assert.equal(v.getUint32(20), id === "video-inspector" ? 16 : 146)
      }
    }
  } finally {
    await p.close()
  }
}
