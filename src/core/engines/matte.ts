import type { Engine, Options } from "../types"
import { detectImage } from "./image"
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
const rgb = (s: string) => {
  if (!/^#[a-f0-9]{6}$/i.test(s)) throw new Error("Use a six-digit hex color.")
  return [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16))
}
export const hexColor = (r: number, g: number, b: number) =>
  "#" +
  [r, g, b].map((n) => Math.round(n).toString(16).padStart(2, "0")).join("")
function sampleEdge(src: Uint8ClampedArray, w: number, h: number) {
  const bins = new Map<number, { count: number; sums: number[] }>()
  function sample(i: number) {
    if (src[i + 3] < 128) return
    const k =
        ((src[i] >> 4) << 8) | ((src[i + 1] >> 4) << 4) | (src[i + 2] >> 4),
      b = bins.get(k) ?? { count: 0, sums: [0, 0, 0] }
    b.count++
    for (let j = 0; j < 3; j++) b.sums[j] += src[i + j]
    bins.set(k, b)
  }
  for (let x = 0; x < w; x += Math.max(1, Math.floor(w / 200))) {
    sample(4 * x)
    sample(4 * ((h - 1) * w + x))
  }
  for (let y = 0; y < h; y += Math.max(1, Math.floor(h / 200))) {
    sample(4 * y * w)
    sample(4 * ((y + 1) * w - 1))
  }
  const v = [...bins.values()].sort((a, b) => b.count - a.count)[0]
  return v
    ? hexColor(v.sums[0] / v.count, v.sums[1] / v.count, v.sums[2] / v.count)
    : "#ffffff"
}
function feather(mask: Uint8Array, w: number, h: number, r: number) {
  if (!r) return mask
  const hor = new Float32Array(w * h),
    out = new Uint8Array(w * h),
    span = r * 2 + 1
  for (let y = 0; y < h; y++) {
    let s = 0
    for (let x = -r; x <= r; x++) s += mask[y * w + clamp(x, 0, w - 1)]
    for (let x = 0; x < w; x++) {
      hor[y * w + x] = s / span
      s +=
        mask[y * w + clamp(x + r + 1, 0, w - 1)] -
        mask[y * w + clamp(x - r, 0, w - 1)]
    }
  }
  for (let x = 0; x < w; x++) {
    let s = 0
    for (let y = -r; y <= r; y++) s += hor[clamp(y, 0, h - 1) * w + x]
    for (let y = 0; y < h; y++) {
      out[y * w + x] = Math.min(mask[y * w + x], Math.round(s / span))
      s +=
        hor[clamp(y + r + 1, 0, h - 1) * w + x] -
        hor[clamp(y - r, 0, h - 1) * w + x]
    }
  }
  return out
}
export function applyMatte(
  src: Uint8ClampedArray,
  w: number,
  h: number,
  o: Options,
) {
  const n = w * h,
    target =
      o.target === "auto"
        ? sampleEdge(src, w, h)
        : String(o.target).toLowerCase(),
    bg = rgb(target),
    replacement = rgb(String(o.color)),
    t = Number(o.tolerance),
    green = o.method === "Green screen",
    channel = bg[2] > bg[1] ? 2 : 1,
    other = channel === 1 ? 2 : 1,
    mask = new Uint8Array(n),
    limit = (t * 2.55) ** 2 * 9
  for (let i = 0; i < n; i++) {
    const k = i * 4,
      r = src[k],
      g = src[k + 1],
      b = src[k + 2],
      m = (r + bg[0]) / 2
    if (green) {
      const dominance = src[k + channel] - Math.max(r, src[k + other]),
        remove = clamp((dominance - (90 - t * 0.9)) / 40, 0, 1)
      mask[i] = Math.round(255 * (1 - remove))
    } else
      mask[i] =
        !src[k + 3] ||
        (2 + m / 256) * (r - bg[0]) ** 2 +
          4 * (g - bg[1]) ** 2 +
          (2 + (255 - m) / 256) * (b - bg[2]) ** 2 <=
          limit
          ? 0
          : 255
  }
  if (o.method === "From edges") {
    const queue = new Uint32Array(n)
    let end = 0,
      read = 0
    const add = (i: number) => {
      if (!mask[i]) {
        mask[i] = 1
        queue[end++] = i
      }
    }
    for (let x = 0; x < w; x++) {
      add(x)
      add((h - 1) * w + x)
    }
    for (let y = 0; y < h; y++) {
      add(y * w)
      add(y * w + w - 1)
    }
    while (read < end) {
      const i = queue[read++],
        x = i % w
      if (x) add(i - 1)
      if (x + 1 < w) add(i + 1)
      if (i >= w) add(i - w)
      if (i + w < n) add(i + w)
    }
    for (let i = 0; i < n; i++) mask[i] = mask[i] === 1 ? 0 : 255
  }
  const r = Number(o.softness),
    low = feather(mask, w, h, Math.floor(r)),
    high = r % 1 ? feather(mask, w, h, Math.ceil(r)) : low,
    out = new Uint8ClampedArray(src.length)
  let removed = 0
  for (let i = 0; i < n; i++) {
    const k = i * 4,
      coverage = (low[i] + high[i]) / 510,
      alpha = (coverage * src[k + 3]) / 255
    removed += 1 - mask[i] / 255
    for (let ch = 0; ch < 3; ch++) {
      let c = src[k + ch]
      if (green && mask[i] < 255 && ch === channel)
        c = Math.min(c, Math.max(src[k], src[k + other]))
      else if (!green && o.fringe && coverage > 0 && coverage < 1)
        c = clamp((c - bg[ch] * (1 - coverage)) / coverage, 0, 255)
      out[k + ch] = o.replace
        ? c * alpha + replacement[ch] * (1 - alpha)
        : alpha
          ? c
          : 0
    }
    out[k + 3] = o.replace ? 255 : alpha * 255
  }
  return { data: out, target, removed: Math.round((removed / n) * 100) }
}
export const runMatte: Engine = async (input, o) => {
  const file = input as File
  if (!file.size || file.size > 32 * 1024 * 1024)
    throw new Error("Choose an image up to 32 MiB.")
  detectImage(new Uint8Array(await file.slice(0, 64).arrayBuffer()))
  const bm = await createImageBitmap(file)
  try {
    const w = bm.width,
      h = bm.height
    if (w * h > 20_000_000)
      throw new Error("Choose a photo up to 20 megapixels.")
    const cv = new OffscreenCanvas(w, h),
      c = cv.getContext("2d", { willReadFrequently: true })
    if (!c) throw new Error("Canvas unavailable.")
    c.drawImage(bm, 0, 0)
    const image = c.getImageData(0, 0, w, h),
      r = applyMatte(image.data, w, h, o)
    image.data.set(r.data)
    c.putImageData(image, 0, 0)
    const ext = String(o.format).toLowerCase(),
      mime = "image/" + ext,
      b = await cv.convertToBlob({ type: mime, quality: 1 })
    if (b.type !== mime) throw new Error("This export format is unavailable.")
    return {
      value: b,
      mime,
      filename:
        (file.name?.replace(/\.[^.]+$/, "") || "image") + "-no-bg." + ext,
      metrics: {
        width: w,
        height: h,
        background: r.target,
        removed: r.removed,
      },
    }
  } finally {
    bm.close()
  }
}
