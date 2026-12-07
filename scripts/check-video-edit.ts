import assert from "node:assert/strict"
import type { Browser } from "playwright-core"
import { videoEditIds } from "../src/core/engines/video-edit-specs"
export async function checkVideoEdit(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    for (const id of videoEditIds) {
      await p.goto(new URL("/tools/" + id + "/", url).href)
      await p
        .getByLabel("Open local video")
        .setInputFiles("tests/fixtures/moving-video.mp4")
      await p.getByRole("button", { name: "Export", exact: true }).waitFor()
      if (id === "mute-video")
        await p.getByRole("checkbox", { name: "Remove audio" }).check()
      if (
        id === "video-converter" &&
        (await p.getByRole("button", { name: "MP4", exact: true }).count())
      )
        await p.getByRole("button", { name: "MP4", exact: true }).click()
      if (id === "video-trim")
        await p.getByLabel("Start", { exact: true }).fill("0.25")
      const down = p.waitForEvent("download", { timeout: 16000 })
      await p.getByRole("button", { name: "Export", exact: true }).click()
      const d = await down,
        raw = await Bun.file((await d.path())!).bytes(),
        mp4 = d.suggestedFilename().endsWith(".mp4")
      assert.ok(raw.length > 100)
      if (!mp4) {
        const text = Buffer.from(raw).toString("latin1")
        assert.ok(text.includes("V_VP"))
        assert.equal(text.includes("A_OPUS"), id !== "mute-video")
      }
      const info = await p.evaluate(
        async ({ bytes, mime }) => {
          const v = document.createElement("video"),
            url = URL.createObjectURL(
              new Blob([new Uint8Array(bytes)], { type: mime }),
            )
          try {
            await new Promise<void>((ok, bad) => {
              v.onloadedmetadata = () => ok()
              v.onerror = () => bad(Error("Unreadable encoded file"))
              v.src = url
            })
            return { w: v.videoWidth, h: v.videoHeight, d: v.duration }
          } finally {
            v.removeAttribute("src")
            v.load()
            URL.revokeObjectURL(url)
          }
        },
        { bytes: Array.from(raw), mime: mp4 ? "video/mp4" : "video/webm" },
      )
      const dims =
        id === "video-crop"
          ? [100, 100]
          : id === "video-rotate"
            ? [100, 160]
            : ["video-compress", "video-resize"].includes(id)
              ? [80, 50]
              : [160, 100]
      assert.deepEqual([info.w, info.h], dims, id)
      if (!mp4)
        assert.ok(
          Math.abs(
            info.d -
              (id === "video-speed" ? 0.5 : id === "video-trim" ? 0.75 : 1),
          ) < 0.15,
          id + " " + info.d,
        )
    }
  } finally {
    await p.close()
  }
}
