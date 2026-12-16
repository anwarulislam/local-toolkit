import { unzipSync } from "fflate"
import assert from "node:assert/strict"
import type { Browser } from "playwright-core"
import { captureIds } from "../src/core/engines/capture-specs"
export async function checkCapture(browser: Browser, url: URL) {
  const p = await browser.newPage()
  await p.addInitScript(() => {
    const synth = async (o: MediaStreamConstraints) => {
      const s = new MediaStream()
      if (o.video) {
        const c = document.createElement("canvas")
        c.width = 160
        c.height = 100
        const t = c.captureStream(8).getVideoTracks()[0]
        let frame = 0
        const timer = setInterval(() => {
          const x = c.getContext("2d")!
          x.fillStyle = frame++ % 2 ? "orange" : "navy"
          c.dataset.frames = String(frame)
          x.fillRect(0, 0, 160, 100)
          if (t.readyState === "ended") clearInterval(timer)
        }, 65)
        c.hidden = true
        document.body.append(c)
        s.addTrack(t)
      }
      if (o.audio) {
        const a = new AudioContext(),
          osc = a.createOscillator(),
          dest = a.createMediaStreamDestination()
        osc.connect(dest)
        osc.start()
        await a.resume()
        s.addTrack(dest.stream.getAudioTracks()[0])
      }
      return s
    }
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
      value: synth,
    })
    Object.defineProperty(navigator.mediaDevices, "getDisplayMedia", {
      value: () => synth({ video: true, audio: true }),
    })
  })
  const button = (name: string) => p.getByRole("button", { name, exact: true })
  async function downloadAll() {
    const all = p.waitForEvent("download")
    await button("Download all").click()
    return unzipSync(await Bun.file((await (await all).path())!).bytes())
  }
  try {
    for (const id of captureIds) {
      await p.goto(new URL("/tools/" + id + "/", url).href)
      if (id !== "screen-recorder")
        await p
          .getByRole("button", {
            name: id === "voice-recorder" ? "Test microphone" : "Start camera",
            exact: true,
          })
          .click()
      if (id === "webcam-photo") {
        await p.getByRole("button", { name: "Take photo" }).click()
        const dl = p.waitForEvent("download")
        await p.getByRole("button", { name: "PNG", exact: true }).click()
        const raw = await Bun.file((await (await dl).path())!).bytes(),
          v = new DataView(raw.buffer, raw.byteOffset)
        assert.equal(v.getUint32(16), 160)
        assert.equal(v.getUint32(20), 100)
        await button("Off").click()
        await button("Take photo").click()
        await p.getByLabel("Rename Photo 1").fill("Portrait")
        await p.getByLabel("Rename Photo 2").fill("Portrait")
        const photos = await downloadAll()
        assert.deepEqual(Object.keys(photos).sort(), [
          "Portrait (2).png",
          "Portrait.png",
        ])
        assert.deepEqual(photos["Portrait (2).png"], raw)
      } else {
        await p.getByRole("button", { name: "Record", exact: true }).click()
        if (id !== "voice-recorder")
          await p.waitForFunction(
            () =>
              Number(
                document.querySelector<HTMLCanvasElement>("canvas[data-frames]")
                  ?.dataset.frames,
              ) >= 12,
          )
        else await p.waitForTimeout(800)
        await p.getByRole("button", { name: "Pause", exact: true }).click()
        await p.getByRole("button", { name: "Resume", exact: true }).click()
        await p.waitForTimeout(800)
        await p.getByRole("button", { name: "Stop", exact: true }).click()
        const save = p.getByRole("button", {
          name:
            id === "voice-recorder" ? "Download WAV" : /^Download (WEBM|MP4)$/,
        })
        try {
          await save.waitFor({ timeout: 12000 })
        } catch {
          throw Error(
            id + " failed to finish: " + (await p.locator("main").innerText()),
          )
        }
        const dl = p.waitForEvent("download")
        await save.click()
        const raw = await Bun.file((await (await dl).path())!).bytes()
        assert.ok(raw.length > 150)
        if (id === "voice-recorder")
          assert.equal(new TextDecoder().decode(raw.slice(0, 4)), "RIFF")
        if (id === "voice-recorder") {
          await button("Play Recording 1").click()
          await button("Pause Recording 1").click()
          await p
            .getByRole("slider", { name: "Seek recording" })
            .press("ArrowRight")
          assert.ok(
            await p
              .locator("audio")
              .evaluate((el: HTMLAudioElement) => el.currentTime > 0),
          )
          await p.getByLabel("Rename Recording 1").fill("Interview")
          const original = p.waitForEvent("download")
          await p.getByRole("button", { name: /^Download (WEBM|M4A)$/ }).click()
          assert.match(
            (await original).suggestedFilename(),
            /^Interview\.(webm|m4a)$/,
          )
          await button("Trim").click()
          await p.getByLabel("Trim start").press("PageUp")
          await p.getByLabel("Trim end").press("PageDown")
          await button("Apply trim").click()
          await button("Restore original").waitFor()
          await button("3s").click()
          await button("Record").click()
          await p.locator("main").getByText("Starting in 3").waitFor()
          await button("Cancel").click()
          await button("Off").click()
          await button("Record").click()
          await button("Pause").waitFor()
          await p.waitForTimeout(800)
          await button("Stop").click()
          await p.getByLabel("Rename Recording 2").waitFor()
          assert.equal(await p.locator("audio").count(), 2)
          const archive = await downloadAll()
          assert.equal(Object.keys(archive).length, 2)
          assert.ok(
            Object.keys(archive).some((name) =>
              /^Recording 2\.(webm|m4a)$/.test(name),
            ),
          )
          const trimmed = archive["Interview.wav"]
          assert.equal(new TextDecoder().decode(trimmed.slice(0, 4)), "RIFF")
          assert.ok(trimmed.length > 44 && trimmed.length < raw.length * 0.9)
          await button("Restore original").click()
          await button("Discard").first().click()
          assert.equal(
            await p.getByLabel("Rename Recording 1").inputValue(),
            "Interview",
          )
          await button("Test microphone").click()
        }
        await button("Discard").click()
        if (id === "screen-recorder") {
          await button("3s").click()
          await button("Record").click()
          await p.locator("main").getByText("Starting in 3").waitFor()
          const preview = p.getByLabel("Live preview")
          const stream = await preview.evaluateHandle(
            (video: HTMLVideoElement) => video.srcObject as MediaStream,
          )
          await stream.evaluate((s) => {
            const display = s.getVideoTracks()[0]
            display.stop()
            display.dispatchEvent(new Event("ended"))
          })
          await button("Record").waitFor()
          assert.ok(
            await stream.evaluate((s) =>
              s.getTracks().every((t) => t.readyState === "ended"),
            ),
          )
          await stream.dispose()
        }
      }
      if (id !== "screen-recorder")
        await p.getByRole("button", { name: "Turn off" }).click()
    }
  } finally {
    await p.close()
  }
}
