import type { Engine, Options } from "../types"
import { effectModes } from "./effects-specs"
const clamp = (v: number, max = 255) => Math.max(0, Math.min(max, v))
function rgb(s: string) {
  if (!/^#[\da-f]{6}$/i.test(s)) throw new Error("Use a six-digit hex color.")
  return [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16))
}
function hue(r: number, g: number, b: number) {
  const lo = Math.min(r, g, b),
    hi = Math.max(r, g, b),
    d = hi - lo
  return !d
    ? 0
    : ((hi === r ? (g - b) / d : hi === g ? 2 + (b - r) / d : 4 + (r - g) / d) +
        6) %
        6
}
function hueComponent(h: number) {
  return clamp(Math.abs(((h + 6) % 6) - 3) - 1, 1)
}
function box(src: Uint8ClampedArray, w: number, h: number, r: number) {
  const run = (
    a: Uint8ClampedArray,
    b: Uint8ClampedArray,
    len: number,
    lines: number,
    step: number,
    stride: number,
  ) => {
    for (let l = 0; l < lines; l++)
      for (let c = 0; c < 3; c++) {
        const base = l * stride + c
        let sum = 0
        for (let k = -r; k <= r; k++) sum += a[base + clamp(k, len - 1) * step]
        for (let x = 0; x < len; x++) {
          b[base + x * step] = sum / (2 * r + 1)
          sum +=
            a[base + clamp(x + r + 1, len - 1) * step] -
            a[base + clamp(x - r, len - 1) * step]
        }
      }
  }
  const tmp = new Uint8ClampedArray(src.length),
    dst = new Uint8ClampedArray(src.length)
  run(src, tmp, w, h, 4, w * 4)
  run(tmp, dst, h, w, w * 4, 4)
  return dst
}
function smooth(src: Uint8ClampedArray, w: number, h: number, r: number) {
  const half = Math.max(1, Math.round(r / 2))
  let result = src
  for (let n = 0; n < 3; n++) result = box(result, w, h, half)
  return result
}
function blocks(
  src: Uint8ClampedArray,
  w: number,
  h: number,
  n: number,
  dots: boolean,
) {
  const dst = new Uint8ClampedArray(src.length)
  for (let y = 0; y < h; y += n)
    for (let x = 0; x < w; x += n) {
      const dx = Math.min(n, w - x),
        dy = Math.min(n, h - y),
        avg = [0, 0, 0],
        count = dx * dy
      for (let j = 0; j < dy; j++)
        for (let k = 0; k < dx; k++) {
          const i = ((y + j) * w + x + k) * 4
          for (let c = 0; c < 3; c++) avg[c] += src[i + c] / count
        }
      const radius =
        Math.sqrt(
          1 - (0.299 * avg[0] + 0.587 * avg[1] + 0.114 * avg[2]) / 255,
        ) *
        n *
        0.58
      for (let j = 0; j < dy; j++)
        for (let k = 0; k < dx; k++) {
          const i = ((y + j) * w + x + k) * 4
          const ink =
            (k + 0.5 - n / 2) ** 2 + (j + 0.5 - n / 2) ** 2 <= radius ** 2
              ? 17
              : 255
          for (let c = 0; c < 3; c++) dst[i + c] = dots ? ink : avg[c]
        }
    }
  return dst
}
/** Apply an effect to straight RGBA pixels without browser or React dependencies. */
export function effectPixels(
  src: Uint8ClampedArray,
  w: number,
  h: number,
  o: Options,
  random = Math.random,
) {
  const dst = new Uint8ClampedArray(src),
    mode = String(o.effect),
    strength = Number(o.strength) / 100
  if (src.length !== w * h * 4 || !w || !h)
    throw new Error("Invalid image dimensions.")
  if (!strength) return dst
  const low = rgb(String(o.shadows)),
    high = rgb(String(o.highlights)),
    tint = rgb(String(o.tint)),
    tintHue = hue(tint[0], tint[1], tint[2]),
    tmax = Math.max(...tint),
    tmin = Math.min(...tint),
    tintSat =
      tmax === tmin ? 0 : (tmax - tmin) / (255 - Math.abs(tmax + tmin - 255)),
    temp = Number(o.temperature) * 0.6,
    shift = Number(o.hue) / 60,
    gexp = 100 / Number(o.gamma),
    level = 255 / (Number(o.levels) - 1),
    threshold = Number(o.threshold),
    contrast =
      (259 * (255 + Number(o.contrast))) / (255 * (259 - Number(o.contrast))),
    pre =
      mode === "Blur"
        ? smooth(src, w, h, Number(o.radius))
        : mode === "Pencil sketch"
          ? smooth(src, w, h, 2 * Number(o.line))
          : mode === "Pixelate" || mode === "Halftone dots"
            ? blocks(
                src,
                w,
                h,
                Number(mode === "Pixelate" ? o.block : o.dot),
                mode === "Halftone dots",
              )
            : undefined
  const lum = (i: number) =>
    0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2]
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = 4 * (y * w + x),
        r = src[i],
        g = src[i + 1],
        b = src[i + 2],
        l = lum(i),
        hs = hue(r, g, b) + shift,
        lo = Math.min(r, g, b),
        chroma = Math.max(r, g, b) - lo,
        noise =
          mode === "Film grain" ? (random() * 2 - 1) * Number(o.grain) : 0,
        idx = (xx: number, yy: number) =>
          (clamp(yy, h - 1) * w + clamp(xx, w - 1)) * 4,
        light = l / 255,
        tintChroma = (1 - Math.abs(2 * light - 1)) * tintSat * 255
      let mult = 1,
        edge = 0
      if (mode === "Vignette") {
        const d = Math.hypot(x - w / 2, y - h / 2) / Math.hypot(w / 2, h / 2),
          inner = (Number(o.size) / 100) * 0.9
        mult =
          1 - 0.85 * clamp((d - inner) / Math.max(0.001, 1 - inner), 1) ** 2
      }
      if (mode === "Edge detection") {
        const tl = lum(idx(x - 1, y - 1)),
          tr = lum(idx(x + 1, y - 1)),
          bl = lum(idx(x - 1, y + 1)),
          br = lum(idx(x + 1, y + 1))
        const gx =
            tr + br - tl - bl + 2 * (lum(idx(x + 1, y)) - lum(idx(x - 1, y))),
          gy = bl + br - tl - tr + 2 * (lum(idx(x, y + 1)) - lum(idx(x, y - 1)))
        edge = Math.hypot(clamp(128 + gx) - 128, clamp(128 + gy) - 128)
      }
      for (let c = 0; c < 3; c++) {
        const v = src[i + c]
        let out = v
        switch (mode) {
          case "Grayscale":
            out = l
            break
          case "Sepia":
            out =
              c === 0
                ? 0.393 * r + 0.769 * g + 0.189 * b
                : c === 1
                  ? 0.349 * r + 0.686 * g + 0.168 * b
                  : 0.272 * r + 0.534 * g + 0.131 * b
            break
          case "Invert":
            out = 255 - v
            break
          case "Duotone":
            out = low[c] + (high[c] - low[c]) * light
            break
          case "Posterize":
            out = Math.round(v / level) * level
            break
          case "Threshold (black & white)":
            out = l >= threshold ? 255 : 0
            break
          case "Solarize":
            out = v >= threshold ? 255 - v : v
            break
          case "Emboss":
            out =
              v +
              2 * (src[idx(x + 1, y + 1) + c] - src[idx(x - 1, y - 1) + c]) +
              src[idx(x + 1, y) + c] -
              src[idx(x - 1, y) + c] +
              src[idx(x, y + 1) + c] -
              src[idx(x, y - 1) + c]
            break
          case "Edge detection":
            out = edge
            break
          case "Pencil sketch": {
            const a = pre!,
              bl = 0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2]
            out = bl <= 0 ? 255 : 255 * Math.pow(l / bl, 1 + Number(o.line) / 4)
            break
          }
          case "Halftone dots":
          case "Pixelate":
          case "Blur":
            out = pre![i + c]
            break
          case "Colorize":
            out =
              l +
              tintChroma *
                (hueComponent(tintHue + (c === 0 ? 0 : c === 1 ? 4 : 2)) - 0.5)
            break
          case "Vignette":
            out = v * mult
            break
          case "Film grain":
            out = v + noise
            break
          case "Gamma":
            out = 255 * (v / 255) ** gexp
            break
          case "Sharpen":
            out =
              5 * v -
              src[idx(x - 1, y) + c] -
              src[idx(x + 1, y) + c] -
              src[idx(x, y - 1) + c] -
              src[idx(x, y + 1) + c]
            break
          case "Brightness & contrast":
            out = contrast * (v - 128) + 128
            break
          case "Hue shift":
            out =
              lo + chroma * hueComponent(hs + (c === 0 ? 0 : c === 1 ? 4 : 2))
            break
          case "Warm / cool":
            out = v + (c === 0 ? temp : c === 2 ? -temp : 0)
            break
        }
        dst[i + c] = v + (clamp(out) - v) * strength
      }
    }
  return dst
}
export const runEffects: Engine = async (input, o) => {
  const file = input as Blob
  if (!file.size || file.size > 32 * 1024 * 1024)
    throw new Error("Choose a nonempty image up to 32 MiB.")
  const bm = await createImageBitmap(file).catch(() => {
    throw new Error("This browser could not decode the image.")
  })
  try {
    const { width: w, height: h } = bm
    if (w * h > 24_000_000)
      throw new Error("This effect supports images up to 24 megapixels.")
    const canvas = new OffscreenCanvas(w, h),
      ctx = canvas.getContext("2d", { willReadFrequently: true })
    if (!ctx) throw new Error("2D rendering is unavailable.")
    ctx.drawImage(bm, 0, 0)
    const data = ctx.getImageData(0, 0, w, h)
    data.data.set(effectPixels(data.data, w, h, o))
    ctx.putImageData(data, 0, 0)
    const fmt = String(o.format).toLowerCase(),
      mime = "image/" + (fmt === "jpg" ? "jpeg" : fmt),
      blob = await canvas.convertToBlob({ type: mime, quality: 0.92 })
    if (blob.type !== mime)
      throw new Error("This browser cannot export " + o.format + ".")
    const suffix = effectModes.find((m) => m[1] === o.effect)![2]
    return {
      value: blob,
      filename:
        ((file as File).name?.replace(/\.[^.]+$/, "") || "image") +
        "-" +
        suffix +
        "." +
        fmt,
      mime,
      metrics: { Width: w, Height: h },
    }
  } finally {
    bm.close()
  }
}
