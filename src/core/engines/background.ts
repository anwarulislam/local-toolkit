import type { Options, Engine } from "../types"
import { bgModes } from "./background-specs"
import { channels } from "./style"
export function colorsOf(o: Options) {
  const c = String(o.colors)
    .split(",")
    .map((v) => v.trim())
  if (c.length < 1 || c.length > 12)
    throw new Error("Choose between one and twelve colors.")
  c.forEach(channels)
  return c
}
export function patternCss(o: Options) {
  const c = colorsOf(o),
    [bg, fg = bg] = c,
    i = bgModes.indexOf(String(o.mode)),
    s = Number(o.scale),
    weight = Number(o.weight),
    line = Math.max(1, Math.round((s * weight) / 200)),
    thick = Math.max(1, Math.round((s * weight) / 100)),
    a = Number(o.angle)
  switch (i) {
    case 0:
      return "background: " + bg + ";"
    case 1:
      return (
        "background: linear-gradient(" +
        a +
        "deg, " +
        (c.length === 1 ? [bg, bg] : c).join(", ") +
        ");"
      )
    case 2:
      return (
        "background: radial-gradient(circle, " +
        (c.length === 1 ? [bg, bg] : c).join(", ") +
        ");"
      )
    case 5:
      return `background-color: ${bg};\nbackground-image: radial-gradient(${fg} ${line}px, transparent 0);\nbackground-size: ${s}px ${s}px;\nbackground-position: ${s / 2}px ${s / 2}px;`
    case 6:
      return `background-color: ${bg};\nbackground-image: linear-gradient(${fg} ${line}px, transparent 0), linear-gradient(90deg, ${fg} ${line}px, transparent 0);\nbackground-size: ${s}px ${s}px;`
    case 7:
    case 8:
      return `background: repeating-linear-gradient(${i === 8 ? 45 : (a + 90) % 360}deg, ${fg} 0 ${thick}px, ${bg} ${thick}px ${s}px);`
    case 9:
      return `background-color: ${bg};\nbackground-image: conic-gradient(${fg} 25%, transparent 0 50%, ${fg} 0 75%, transparent 0);\nbackground-size: ${2 * s}px ${2 * s}px;`
    default:
      return ""
  }
}
export function renderBackground(o: Options) {
  const w = Number(o.width),
    h = Number(o.height),
    c = colorsOf(o),
    i = bgModes.indexOf(String(o.mode)),
    s = Number(o.scale),
    weight = Number(o.weight) / 100,
    angle = (Number(o.angle) * Math.PI) / 180,
    bg = c[0],
    fg = c[1] || c[0]
  if (w * h > 48000000)
    throw new Error("Reduce the output to 48 megapixels or less.")
  const canvas = new OffscreenCanvas(w, h),
    x = canvas.getContext("2d", { willReadFrequently: i === 4 })!
  let seed = Number(o.seed) >>> 0
  const rnd = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  x.fillStyle = bg
  x.fillRect(0, 0, w, h)
  x.fillStyle = fg
  x.strokeStyle = fg
  x.lineWidth = Math.max(1, s * weight * 0.5)
  if (i === 1 || i === 2) {
    const vx = Math.sin(angle),
      vy = -Math.cos(angle),
      span = (Math.abs(vx) * w + Math.abs(vy) * h) / 2,
      g =
        i === 2
          ? x.createRadialGradient(
              w / 2,
              h / 2,
              0,
              w / 2,
              h / 2,
              Math.hypot(w, h) / 2,
            )
          : x.createLinearGradient(
              w / 2 - vx * span,
              h / 2 - vy * span,
              w / 2 + vx * span,
              h / 2 + vy * span,
            )
    c.forEach((color, i) =>
      g.addColorStop(i / Math.max(1, c.length - 1), color),
    )
    x.fillStyle = g
    x.fillRect(0, 0, w, h)
  }
  if (i === 3) {
    for (let j = c.length - 1; j >= 1; j--) {
      const cx = rnd() * w,
        cy = rnd() * h,
        r = Math.max(w, h) * (0.55 + rnd() * 0.25),
        g = x.createRadialGradient(cx, cy, 0, cx, cy, r)
      g.addColorStop(0, c[j])
      g.addColorStop(0.4, c[j] + "eb")
      g.addColorStop(1, c[j] + "00")
      x.fillStyle = g
      x.fillRect(0, 0, w, h)
    }
  }
  if (i === 4) {
    const data = x.createImageData(w, h),
      rgb = channels(bg)
    for (let p = 0; p < data.data.length; p += 4) {
      const d = (rnd() - 0.5) * 255 * weight
      data.data[p] = rgb[0] + d
      data.data[p + 1] = rgb[1] + d
      data.data[p + 2] = rgb[2] + d
      data.data[p + 3] = 255
    }
    x.putImageData(data, 0, 0)
  }
  if (i === 7 || i === 8) {
    const a = i === 8 ? -Math.PI / 4 : angle - Math.PI / 2,
      r = Math.hypot(w, h)
    x.rotate(a)
    for (let j = -Math.ceil(r / s); j <= Math.ceil(r / s); j++)
      x.fillRect(-r, j * s, 2 * r, Math.max(1, s * weight))
  }
  if (i === 6) {
    x.beginPath()
    for (let X = 0; X <= w; X += s) {
      x.moveTo(X, 0)
      x.lineTo(X, h)
    }
    for (let y = 0; y <= h; y += s) {
      x.moveTo(0, y)
      x.lineTo(w, y)
    }
    x.stroke()
  }
  if (i === 5 || i === 9 || i === 12 || i === 13)
    for (let row = 0; row <= Math.ceil(h / s); row++)
      for (let col = 0; col <= Math.ceil(w / s); col++) {
        const X = col * s,
          y = row * s
        if (i === 5) {
          x.beginPath()
          x.arc(
            X + s / 2,
            y + s / 2,
            Math.max(1, (s * weight) / 2),
            0,
            2 * Math.PI,
          )
          x.fill()
        } else if (i === 13) {
          x.beginPath()
          x.arc(X, y, s / 2, 0, Math.PI * 2)
          x.stroke()
        } else if (i === 9) {
          if ((row + col) % 2 === 0) x.fillRect(X, y, s, s)
        } else {
          for (const flip of [0, 1]) {
            x.beginPath()
            const b = X + (row % 2 ? 0 : -s / 2) + (flip * s) / 2
            x.moveTo(b, y + flip * s)
            x.lineTo(b + s, y + flip * s)
            x.lineTo(b + s / 2, y + (1 - flip) * s)
            x.closePath()
            x.fillStyle = c[Math.floor(rnd() * c.length)]
            x.fill()
          }
        }
      }
  if (i === 10 || i === 11) {
    for (let y = 0; y < h + s; y += s) {
      x.beginPath()
      for (let X = 0; X <= w; X++) {
        const v =
          i === 10
            ? (Math.sin((Math.PI * X) / s) * s) / 4
            : ((1 - Math.abs((2 * (X % s)) / s - 1)) * s) / 3
        if (!X) x.moveTo(X, y + v)
        else x.lineTo(X, y + v)
      }
      x.stroke()
    }
  }
  return canvas
}
export const runBackground: Engine = async (_, o) => {
  const c = renderBackground(o),
    jpg = o.format === "JPG",
    value = await c.convertToBlob({
      type: jpg ? "image/jpeg" : "image/png",
      quality: 0.94,
    })
  return {
    value,
    mime: value.type,
    filename:
      "background-" + c.width + "x" + c.height + "." + (jpg ? "jpg" : "png"),
    metrics: { Width: c.width, Height: c.height, CSS: patternCss(o) },
  }
}
