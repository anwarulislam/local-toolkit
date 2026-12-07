import { GIFEncoder, quantize, applyPalette } from "gifenc"
import { parseGIF, decompressFrame } from "gifuct-js"
import { zipSync } from "fflate"
import { openVideo, seekVideo } from "./video-source"
import type { Engine, Options, RunContext } from "../types"
export function appendFrame(
  g: ReturnType<typeof GIFEncoder>,
  data: Uint8ClampedArray,
  w: number,
  h: number,
  colors: number,
  delay: number,
  loop: boolean,
) {
  const format = "rgba4444",
    palette = quantize(data, colors, { format, oneBitAlpha: true }),
    idx = applyPalette(data, palette, format),
    transparent = palette.findIndex((v) => v[3] === 0)
  g.writeFrame(idx, w, h, {
    palette,
    delay,
    repeat: loop ? 0 : -1,
    transparent: transparent >= 0,
    transparentIndex: Math.max(0, transparent),
    dispose: 2,
  })
}
function guardFrames(w: number, h: number, n: number) {
  if (
    w * h > 16000000 ||
    n > 800 ||
    w * h * n > 110000000 ||
    w > 8192 ||
    h > 8192
  )
    throw new Error("Reduce the GIF size or frame count before continuing.")
}
export async function unpackGif(file: Blob) {
  if (file.size > 96 * 1024 * 1024)
    throw new Error("Choose a GIF under 96 MiB.")
  const bytes = await file.arrayBuffer()
  if (new TextDecoder().decode(bytes.slice(0, 3)) !== "GIF")
    throw new Error("Choose a GIF file.")
  const gif = parseGIF(bytes),
    { width: w, height: h } = gif.lsd,
    all = gif.frames.filter((f) => "image" in f)
  guardFrames(w, h, all.length)
  if (!all.length) throw new Error("No image frames found.")
  const canvas = new OffscreenCanvas(w, h),
    x = canvas.getContext("2d")!,
    frames: { blob: Blob; delay: number }[] = []
  for (const f of all) {
    const d = f.image.descriptor
    if (
      d.width * d.height > 16000000 ||
      d.left + d.width > w ||
      d.top + d.height > h
    )
      throw new Error("The frame is outside the GIF bounds.")
    const frame = decompressFrame(f, gif.gct, true),
      patch = new OffscreenCanvas(d.width, d.height),
      g = patch.getContext("2d")!,
      pixels = g.createImageData(d.width, d.height)
    pixels.data.set(frame.patch)
    g.putImageData(pixels, 0, 0)
    const saved =
      frame.disposalType === 3
        ? x.getImageData(d.left, d.top, d.width, d.height)
        : null
    x.drawImage(patch, d.left, d.top)
    frames.push({
      blob: await canvas.convertToBlob(),
      delay: frame.delay || 100,
    })
    if (frame.disposalType === 2) {
      x.clearRect(d.left, d.top, d.width, d.height)
      if (
        frame.transparentIndex === undefined &&
        gif.gct?.[gif.lsd.backgroundColorIndex]
      ) {
        x.fillStyle =
          "rgb(" + gif.gct[gif.lsd.backgroundColorIndex].join(",") + ")"
        x.fillRect(d.left, d.top, d.width, d.height)
      }
    }
    if (saved) x.putImageData(saved, d.left, d.top)
  }
  return {
    width: w,
    height: h,
    frames,
    duration: frames.reduce((s, v) => s + v.delay, 0) / 1000,
  }
}
export async function zipGif(frames: { blob: Blob }[], base: string) {
  const files: Record<string, Uint8Array> = {}
  for (let i = 0; i < frames.length; i++)
    files[base + "-" + String(i + 1).padStart(3, "0") + ".png"] =
      new Uint8Array(await frames[i].blob.arrayBuffer())
  return new Blob([new Uint8Array(zipSync(files, { level: 0 }))], {
    type: "application/zip",
  })
}
async function buildGif(input: Blob | Blob[], o: Options, ctx?: RunContext) {
  const gif = GIFEncoder(),
    vid = !Array.isArray(input) ? await openVideo(input, ctx?.signal) : null,
    files = Array.isArray(input) ? input : [],
    bit = files.length ? await createImageBitmap(files[0]) : null
  try {
    const sw = vid?.info.width || bit!.width,
      sh = vid?.info.height || bit!.height,
      w = vid ? Math.min(sw, Number(o.width)) : Number(o.width),
      h = Math.max(1, Math.round((w * sh) / sw)),
      start = Number(o.start) || 0,
      duration = vid
        ? Math.min(Number(o.length), vid.info.duration - start)
        : (Number(o.delay) * files.length) / 1000,
      n = vid ? Math.max(1, Math.round(duration * Number(o.fps))) : files.length
    if (!(duration > 0)) throw new Error("Choose a selection within the video.")
    guardFrames(w, h, n)
    const c = new OffscreenCanvas(w, h),
      x = c.getContext("2d", { willReadFrequently: true })!
    let delay = 0
    for (let i = 0; i < n; i++) {
      ctx?.signal?.throwIfAborted()
      x.clearRect(0, 0, w, h)
      if (vid) {
        await seekVideo(vid.v, start + i / Number(o.fps), ctx?.signal)
        x.drawImage(vid.v, 0, 0, w, h)
        delay = 1000 / Number(o.fps)
      } else {
        const b = i === 0 ? bit! : await createImageBitmap(files[i])
        try {
          const zoom = (o.fit === "Fill" ? Math.max : Math.min)(
              w / b.width,
              h / b.height,
            ),
            W = b.width * zoom,
            H = b.height * zoom
          x.drawImage(b, (w - W) / 2, (h - H) / 2, W, H)
        } finally {
          if (i) b.close()
        }
        delay = Number(o.delay)
      }
      appendFrame(
        gif,
        x.getImageData(0, 0, w, h).data,
        w,
        h,
        Number(o.colors),
        delay,
        !!o.loop,
      )
      ctx?.onItem?.({ index: i, name: "Frame " + (i + 1) + " of " + n })
    }
    gif.finish()
    return {
      value: new Blob([new Uint8Array(gif.bytes())], { type: "image/gif" }),
      mime: "image/gif",
      filename: vid
        ? ((input as File).name || "video").replace(/\.[^.]+$/, "") + ".gif"
        : "animation.gif",
      metrics: { Width: w, Height: h, Frames: n, Duration: duration },
    }
  } finally {
    bit?.close()
    vid?.close()
  }
}
export const runGif: Engine = async (input, o, id, ctx) => {
  if (id !== "gif-frames") return buildGif(input as Blob | Blob[], o, ctx)
  const f = input as File,
    base = (f.name || "image").replace(/\.[^.]+$/, ""),
    g = await unpackGif(f),
    value = await zipGif(g.frames, base)
  return {
    value,
    filename: base + "-frames.zip",
    mime: value.type,
    metrics: {
      Width: g.width,
      Height: g.height,
      Frames: g.frames.length,
      Duration: g.duration,
    },
  }
}
