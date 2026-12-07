import assert from "node:assert/strict"
import type { Browser } from "playwright-core"
import { parseGIF, decompressFrames } from "gifuct-js"
import { unzipSync } from "fflate"
import { gifMakerIds } from "../src/core/engines/gif-specs"
export async function checkGif(browser: Browser, url: URL) {
  const p = await browser.newPage(),
    buffers = await p.evaluate(() =>
      ["#ff8833", "#0022ff"].map((color) => {
        const c = document.createElement("canvas")
        c.width = 80
        c.height = 48
        const x = c.getContext("2d")!
        x.fillStyle = color
        x.fillRect(0, 0, 80, 48)
        return c.toDataURL().split(",")[1]
      }),
    ),
    files = buffers.map((s, i) => ({
      name: "scene" + i + ".png",
      mimeType: "image/png",
      buffer: Buffer.from(s, "base64"),
    }))
  let gif: Uint8Array<ArrayBuffer> = new Uint8Array()
  try {
    for (const id of [...gifMakerIds, "video-to-gif"]) {
      await p.goto(new URL("/tools/" + id + "/", url).href)
      if (id === "video-to-gif")
        await p
          .getByLabel("Open local video")
          .setInputFiles("tests/fixtures/moving-video.mp4")
      else {
        await p.getByLabel("Open frames").setInputFiles(files)
        await p.getByLabel("Width", { exact: true }).fill("160")
        await p.getByLabel("Frame duration", { exact: true }).fill("230")
        await p.getByLabel("Move scene1.png up").click()
      }
      await p.getByRole("button", { name: "Make GIF", exact: true }).click()
      const dl = p.waitForEvent("download")
      await p
        .getByRole("button", {
          name: id === "video-to-gif" ? "Download GIF" : /^GIF \(/,
        })
        .click()
      const raw = new Uint8Array(
          await Bun.file((await (await dl).path())!).arrayBuffer(),
        ),
        g = parseGIF(raw.buffer),
        frames = decompressFrames(g, true)
      assert.equal(frames.length, id === "video-to-gif" ? 12 : 2)
      assert.equal(g.lsd.width, 160)
      if (id !== "video-to-gif") {
        gif = raw
        assert.equal(frames[0].delay, 230)
        assert.ok(frames[0].patch[2] > 200)
      }
    }
    await p.goto(new URL("/tools/gif-frames/", url).href)
    await p.getByLabel("Open GIF").setInputFiles({
      name: "made.gif",
      mimeType: "image/gif",
      buffer: Buffer.from(gif),
    })
    const dl = p.waitForEvent("download")
    await p.getByRole("button", { name: "Download 2 frames" }).click()
    assert.deepEqual(
      Object.keys(
        unzipSync(await Bun.file((await (await dl).path())!).bytes()),
      ),
      ["made-001.png", "made-002.png"],
    )
  } finally {
    await p.close()
  }
}
