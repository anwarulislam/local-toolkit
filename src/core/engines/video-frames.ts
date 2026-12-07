import { zipSync } from "fflate"
import { openVideo, seekVideo } from "./video-source"
import { audioClock } from "./pcm"
import type { Engine } from "../types"
export const frameTimes = (duration: number, n: number) =>
  Array.from({ length: n }, (_, j) => ((j + 0.5) * duration) / n)
export function filmSheet(
  w: number,
  h: number,
  count: number,
  columns: number,
) {
  const cols = Math.min(count, columns),
    rows = Math.ceil(count / cols),
    cw = Math.min(320, w),
    ch = Math.max(1, Math.round((cw * h) / w)),
    W = (cw + 8) * cols + 8,
    H = (ch + 30) * rows + 8
  if (W * H > 48000000 || H > 16384)
    throw new Error(
      "Reduce the number of frames or add columns to fit the canvas.",
    )
  return {
    cw,
    ch,
    W,
    H,
    pos: (j: number) => ({
      x: 8 + (cw + 8) * (j % cols),
      y: 8 + (ch + 30) * Math.floor(j / cols),
    }),
  }
}
export const runVideoFrames: Engine = async (input, o, id, context) => {
  const f = input as File,
    source = await openVideo(f, context?.signal),
    { v, info } = source,
    mode = String(o.mode),
    ext = o.format === "JPEG" ? "jpg" : "png",
    mime = ext === "jpg" ? "image/jpeg" : "image/png",
    base = (f.name || "video").replace(/\.[^.]+$/, ""),
    metrics = {
      Width: info.width,
      Height: info.height,
      Duration: info.duration,
    }
  try {
    const t =
        mode === "Current frame"
          ? [Math.min(Number(o.time), info.duration)]
          : frameTimes(info.duration, Number(o.frames)),
      sheet =
        mode === "Thumbnail sheet"
          ? filmSheet(info.width, info.height, t.length, Number(o.columns))
          : null,
      c = new OffscreenCanvas(sheet?.W || info.width, sheet?.H || info.height),
      x = c.getContext("2d")
    if (!x) throw new Error("Canvas unavailable.")
    x.fillStyle = "white"
    x.fillRect(0, 0, c.width, c.height)
    const files: Record<string, Uint8Array> = {}
    let bytes = 0
    for (let i = 0; i < t.length; i++) {
      context?.signal?.throwIfAborted()
      await seekVideo(v, t[i], context?.signal)
      if (sheet) {
        const { x: px, y } = sheet.pos(i)
        x.drawImage(v, px, y, sheet.cw, sheet.ch)
        x.fillStyle = "#111111"
        x.font = "12px monospace"
        x.fillText(audioClock(t[i]), px + 2, y + sheet.ch + 15)
      } else {
        x.drawImage(v, 0, 0)
        const value = await c.convertToBlob({ type: mime, quality: 0.92 }),
          time = t[i].toFixed(2) + "s." + ext
        if (mode === "Current frame")
          return { value, filename: base + "-" + time, mime, metrics }
        files[base + "-" + String(i + 1).padStart(3, "0") + "-" + time] =
          new Uint8Array(await value.arrayBuffer())
        bytes += value.size
        if (bytes > 192 * 1024 * 1024)
          throw new Error("Reduce the number or size of exported frames.")
      }
      context?.onItem?.({ index: i, name: "Frame " + (i + 1) })
    }
    if (sheet)
      return {
        value: await c.convertToBlob({ type: mime, quality: 0.92 }),
        filename: base + "-thumbnails." + ext,
        mime,
        metrics,
      }
    return {
      value: new Blob([new Uint8Array(zipSync(files, { level: 0 }))], {
        type: "application/zip",
      }),
      filename: base + "-frames.zip",
      mime: "application/zip",
      metrics,
    }
  } finally {
    source.close()
  }
}
