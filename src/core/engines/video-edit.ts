import { fixWebmDuration } from "@fix-webm-duration/fix"
import { openVideo, seekVideo } from "./video-source"
import { recordingType, videoBox } from "./video-edit-specs"
import type { Engine } from "../types"
export const runVideoEdit: Engine = async (input, o, _id, context) => {
  const signal = context?.signal,
    file = input as File,
    source = await openVideo(file, signal),
    { v, info } = source,
    box = videoBox(info.width, info.height, o),
    end = Number(o.end) || info.duration,
    start = Number(o.start),
    speed = Number(o.speed),
    dur = (end - start) / speed,
    fps = Number(o.fps),
    mime = recordingType(String(o.format), !o.mute)
  let stream: MediaStream | undefined,
    audio: AudioContext | undefined,
    interval: ReturnType<typeof setInterval> | undefined,
    rec: MediaRecorder | undefined
  try {
    if (start < 0 || end > info.duration + 0.001 || end <= start)
      throw new Error("Choose a selection within the video.")
    if (!mime)
      throw new Error("This browser cannot record the selected video format.")
    if (box.width * box.height > 33554432)
      throw new Error("Reduce the output size to 32 megapixels or less.")
    const canvas = document.createElement("canvas")
    canvas.width = box.width
    canvas.height = box.height
    const g = canvas.getContext("2d", { alpha: false })
    if (!g || !canvas.captureStream)
      throw new Error("This browser cannot record a canvas.")
    await seekVideo(v, start, signal)
    v.playbackRate = speed
    const draw = () => {
      g.save()
      g.translate(box.width / 2, box.height / 2)
      g.rotate((box.angle * Math.PI) / 180)
      g.scale(o.flipX ? -1 : 1, o.flipY ? -1 : 1)
      const odd = box.angle % 180 !== 0,
        w = odd ? box.height : box.width,
        h = odd ? box.width : box.height
      g.drawImage(v, box.x, box.y, box.cw, box.ch, -w / 2, -h / 2, w, h)
      g.restore()
    }
    draw()
    stream = canvas.captureStream(fps)
    if (!o.mute) {
      audio = new AudioContext()
      const node = audio.createMediaElementSource(v),
        dest = audio.createMediaStreamDestination()
      node.connect(dest)
      v.muted = false
      await audio.resume()
      for (const t of dest.stream.getAudioTracks()) stream.addTrack(t)
    }
    signal?.throwIfAborted()
    rec = new MediaRecorder(stream, {
      mimeType: mime,
      videoBitsPerSecond: Math.max(
        200000,
        Math.round(
          box.width *
            box.height *
            fps *
            (o.quality === "High"
              ? 0.2
              : o.quality === "Medium"
                ? 0.11
                : 0.055),
        ),
      ),
    })
    const chunks: Blob[] = []
    let last = -1,
      bytes = 0
    const blob = await new Promise<Blob>((resolve, reject) => {
      const recorder = rec!,
        stop = () => {
          if (recorder.state !== "inactive") recorder.stop()
        },
        abort = () => {
          stop()
          reject(new DOMException("Export cancelled.", "AbortError"))
        },
        fail = () => {
          stop()
          reject(new Error("The browser could not finish encoding this video."))
        },
        cleanup = () => {
          signal?.removeEventListener("abort", abort)
          v.removeEventListener("ended", stop)
          v.removeEventListener("error", fail)
        }
      recorder.ondataavailable = (e) => {
        if (e.data.size) {
          chunks.push(e.data)
          bytes += e.data.size
          if (bytes > 512 * 1024 * 1024) {
            stop()
            reject(new Error("The encoded video exceeds 512 MiB."))
          }
        }
      }
      recorder.onerror = () => {
        cleanup()
        fail()
      }
      recorder.onstop = () => {
        cleanup()
        resolve(new Blob(chunks, { type: mime.split(";")[0] }))
      }
      signal?.addEventListener("abort", abort, { once: true })
      v.addEventListener("ended", stop, { once: true })
      v.addEventListener("error", fail, { once: true })
      const wall = performance.now()
      recorder.start(200)
      draw()
      void v.play().catch(fail)
      interval = setInterval(() => {
        draw()
        if (v.currentTime >= end - 0.008 || v.ended) {
          stop()
          return
        }
        if (performance.now() - wall > (dur + 15) * 1000) {
          fail()
          return
        }
        const progress = Math.max(
          0,
          Math.min(
            100,
            Math.round(((v.currentTime - start) / (end - start)) * 100),
          ),
        )
        if (progress !== last) {
          last = progress
          context?.onItem?.({ index: last, name: "Exporting " + last + "%" })
        }
      }, 1000 / fps)
    })
    signal?.throwIfAborted()
    if (!blob.size) throw new Error("The encoder produced an empty file.")
    const value =
      o.format === "WEBM"
        ? await fixWebmDuration(blob, dur * 1000, { logger: false })
        : blob
    return {
      value,
      mime: value.type,
      filename:
        (file.name || "video").replace(/\.[^.]+$/, "") +
        "-edited." +
        String(o.format).toLowerCase(),
      metrics: { Width: box.width, Height: box.height, Duration: dur },
    }
  } finally {
    if (interval) clearInterval(interval)
    if (rec && rec.state !== "inactive") rec.stop()
    stream?.getTracks().forEach((t) => t.stop())
    source.close()
    if (audio && audio.state !== "closed") await audio.close()
  }
}
