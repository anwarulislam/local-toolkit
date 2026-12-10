import chroma from "chroma-js"
import { openPhoto } from "./photo"
import { visionModes, visionIds } from "./image-colors-specs"
import type { Engine } from "../types"
// Machado et al., full-severity matrices applied in linear RGB.
const matrices = [
  [1, 0, 0, 0, 1, 0, 0, 0, 1],
  [
    0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182,
    0.04294, 0.968881,
  ],
  [
    0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882,
    -0.048116, 1.051998,
  ],
  [
    1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733,
    0.691367, 0.3039,
  ],
  [0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722],
]
const linear = Array.from({ length: 256 }, (_, i) => {
  const v = i / 255
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
})
function channel(m: number[], i: number, r: number, g: number, b: number) {
  const x = Math.max(0, Math.min(1, m[i] * r + m[i + 1] * g + m[i + 2] * b))
  return Math.round(
    255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055),
  )
}
export function simulate(data: Uint8ClampedArray, mode: string) {
  const m = matrices[visionModes.indexOf(mode)]
  for (let i = 0; i < data.length; i += 4) {
    const r = linear[data[i]],
      g = linear[data[i + 1]],
      b = linear[data[i + 2]]
    data[i] = channel(m, 0, r, g, b)
    data[i + 1] = channel(m, 3, r, g, b)
    data[i + 2] = channel(m, 6, r, g, b)
  }
}
export function simulatedPalette(text: string) {
  const values = text.trim().split(/[\s,]+/)
  if (
    values.length > 64 ||
    values.some((v) => !/^#?(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(v))
  )
    throw new Error("Enter up to 64 hex colors.")
  return visionModes.map((mode) => ({
    mode,
    colors: values.map((v) => {
      const pixel = new Uint8ClampedArray([...chroma(v).rgb(), 255])
      simulate(pixel, mode)
      return chroma(pixel[0], pixel[1], pixel[2]).hex()
    }),
  }))
}
export function dominant(
  data: Uint8ClampedArray,
  count: number,
  format: string,
) {
  const bins = new Map<number, { sum: number[]; count: number }>()
  let total = 0
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue
    total++
    const key =
        (data[i] >> 4) * 256 + (data[i + 1] >> 4) * 16 + (data[i + 2] >> 4),
      bin = bins.get(key) ?? { sum: [0, 0, 0], count: 0 }
    bin.count++
    for (let k = 0; k < 3; k++) bin.sum[k] += data[i + k]
    bins.set(key, bin)
  }
  return [...bins.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, count)
    .map((bin) => {
      const [r, g, b] = bin.sum.map((v) => Math.round(v / bin.count)),
        c = chroma(r, g, b)
      return {
        hex: c.hex(),
        color:
          format === "HEX" ? c.hex() : c.css(format === "RGB" ? "rgb" : "hsl"),
        share: Math.round((100 * bin.count) / total),
      }
    })
}
export const runImageColors: Engine = async (input, o, id) => {
  const vision = visionIds.includes(id)
  if (vision && !(input instanceof Blob))
    return {
      value: JSON.stringify(simulatedPalette(String(o.palette)), null, 2),
      mime: "application/json",
      filename: "simulations.json",
    }
  const bitmap = await openPhoto(input as Blob)
  try {
    const scale = vision
        ? 1
        : Math.min(1, 256 / Math.max(bitmap.width, bitmap.height)),
      c = new OffscreenCanvas(
        Math.max(1, Math.round(bitmap.width * scale)),
        Math.max(1, Math.round(bitmap.height * scale)),
      ),
      ctx = c.getContext("2d")!
    ctx.drawImage(bitmap, 0, 0, c.width, c.height)
    const pixels = ctx.getImageData(0, 0, c.width, c.height)
    if (vision) {
      simulate(pixels.data, String(o.mode))
      ctx.putImageData(pixels, 0, 0)
      return {
        value: await c.convertToBlob(),
        mime: "image/png",
        filename: String(o.mode) + ".png",
      }
    }
    const rows = dominant(pixels.data, Number(o.colors), String(o.format))
    return {
      value:
        ":root {\n" +
        rows.map((r, i) => `  --color-${i + 1}: ${r.color};`).join("\n") +
        "\n}",
      mime: "text/css",
      filename: "palette.css",
      metrics: { colors: JSON.stringify(rows) },
    }
  } finally {
    bitmap.close()
  }
}
