import { fixWebmDuration } from "@fix-webm-duration/fix"
import { recordingType } from "./video-edit-specs"
import type { Options, Engine, Result } from "../types"
export type CaptureSource = { stream: MediaStream; close: () => void }
export async function requestCapture(o: Options): Promise<CaptureSource> {
  const devices = globalThis.navigator?.mediaDevices
  if (!devices)
    throw new Error(
      "Camera and microphone access require a secure browser context.",
    )
  const parts: MediaStream[] = []
  let ctx: AudioContext | undefined
  const close = () => {
    for (const s of parts) for (const t of s.getTracks()) t.stop()
    if (ctx && ctx.state !== "closed") void ctx.close().catch(() => {})
  }
  try {
    const mic = o.device ? { deviceId: { exact: String(o.device) } } : true
    if (o.mode === "Screen") {
      if (!devices.getDisplayMedia)
        throw new Error("Screen recording is unavailable in this browser.")
      const screen = await devices.getDisplayMedia({
        video: true,
        audio: !!o.system,
      })
      parts.push(screen)
      if (o.microphone) parts.push(await devices.getUserMedia({ audio: mic }))
      const tracks = parts.flatMap((s) => s.getAudioTracks()),
        result = new MediaStream(screen.getVideoTracks())
      parts.push(result)
      if (tracks.length > 1) {
        ctx = new AudioContext()
        const dest = ctx.createMediaStreamDestination()
        for (const t of tracks)
          ctx.createMediaStreamSource(new MediaStream([t])).connect(dest)
        await ctx.resume()
        for (const t of dest.stream.getAudioTracks()) result.addTrack(t)
      } else if (tracks[0]) result.addTrack(tracks[0])
      return { stream: result, close }
    }
    const stream = await devices.getUserMedia({
      video:
        o.mode === "Photo" || o.mode === "Webcam"
          ? o.camera
            ? { deviceId: { exact: String(o.camera) } }
            : true
          : false,
      audio:
        o.mode === "Voice"
          ? {
              ...(mic === true ? {} : mic),
              noiseSuppression:
                typeof o.noiseSuppression === "boolean"
                  ? o.noiseSuppression
                  : undefined,
              echoCancellation:
                typeof o.echoCancellation === "boolean"
                  ? o.echoCancellation
                  : undefined,
            }
          : o.mode === "Webcam" && o.microphone
            ? mic
            : false,
    })
    parts.push(stream)
    return { stream, close }
  } catch (e) {
    close()
    throw e
  }
}
export function captureName(mode: string, ext: string, now = new Date()) {
  return (
    (mode === "Photo" ? "webcam-photo" : mode.toLowerCase() + "-recording") +
    "-" +
    now.toISOString().slice(0, 19).replace(/[T:]/g, "-") +
    "." +
    ext
  )
}
export function recordingSession(source: CaptureSource, mode: string) {
  if (typeof MediaRecorder === "undefined")
    throw new Error("This browser does not support recording.")
  const audio = mode === "Voice",
    mime = audio
      ? ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"].find((s) =>
          MediaRecorder.isTypeSupported(s),
        )
      : recordingType("WEBM", !!source.stream.getAudioTracks().length) ||
        recordingType("MP4", !!source.stream.getAudioTracks().length)
  if (!mime) throw new Error("No supported recording format was found.")
  const rec = new MediaRecorder(source.stream, { mimeType: mime }),
    chunks: Blob[] = [],
    media = mime.split(";")[0],
    ext = media.includes("webm") ? "webm" : audio ? "m4a" : "mp4"
  let start = performance.now(),
    acc = 0,
    failed: Error | null = null,
    bytes = 0
  const elapsed = () =>
      acc + (rec.state === "recording" ? performance.now() - start : 0),
    stop = () => {
      if (rec.state === "inactive") return
      acc = elapsed()
      rec.stop()
    }
  const finished = new Promise<Result>((resolve, reject) => {
    rec.ondataavailable = (e) => {
      if (e.data.size) {
        bytes += e.data.size
        if (bytes > 512 * 1024 * 1024) {
          failed = new Error("Recording reached 512 MiB.")
          stop()
        } else chunks.push(e.data)
      }
    }
    rec.onerror = () => {
      failed = new Error("The recording could not be completed.")
      stop()
    }
    rec.onstop = async () => {
      for (const t of source.stream.getTracks())
        t.removeEventListener("ended", stop)
      if (failed) {
        reject(failed)
        return
      }
      try {
        const blob = new Blob(chunks, { type: media })
        if (!blob.size) throw new Error("The recording is empty.")
        const value =
          ext === "webm"
            ? await fixWebmDuration(blob, acc, { logger: false })
            : blob
        resolve({
          value,
          filename: captureName(mode, ext),
          mime: media,
          metrics: { Duration: acc / 1000 },
        })
      } catch (e) {
        reject(e)
      }
    }
  })
  for (const t of source.stream.getTracks())
    t.addEventListener("ended", stop, { once: true })
  rec.start(250)
  return {
    finished,
    stop,
    elapsed,
    pause: () => {
      if (rec.state === "recording") {
        acc = elapsed()
        rec.pause()
      }
    },
    resume: () => {
      if (rec.state === "paused") {
        start = performance.now()
        rec.resume()
      }
    },
    state: () => rec.state,
  }
}
export async function capturePhoto(source: CaptureSource, mirror: boolean) {
  const v = document.createElement("video")
  v.muted = true
  v.playsInline = true
  v.srcObject = source.stream
  try {
    await v.play()
    if (!v.videoWidth) throw new Error("The camera has no readable frame yet.")
    const c = new OffscreenCanvas(v.videoWidth, v.videoHeight),
      x = c.getContext("2d")!
    if (mirror) {
      x.translate(c.width, 0)
      x.scale(-1, 1)
    }
    x.drawImage(v, 0, 0)
    const value = await c.convertToBlob({ type: "image/png" })
    return {
      value,
      filename: captureName("Photo", "png"),
      mime: value.type,
      metrics: { Width: c.width, Height: c.height },
    }
  } finally {
    v.pause()
    v.srcObject = null
  }
}
export const runCapture: Engine = async (_, o, _id, context) => {
  context?.signal?.throwIfAborted()
  const src = await requestCapture(o)
  try {
    context?.signal?.throwIfAborted()
    if (o.mode === "Photo") return await capturePhoto(src, !!o.mirror)
    const s = recordingSession(src, String(o.mode)),
      timer = setTimeout(s.stop, Number(o.seconds) * 1000)
    context?.signal?.addEventListener("abort", s.stop, { once: true })
    try {
      const r = await s.finished
      context?.signal?.throwIfAborted()
      return r
    } finally {
      clearTimeout(timer)
      context?.signal?.removeEventListener("abort", s.stop)
    }
  } finally {
    src.close()
  }
}
