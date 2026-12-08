import { frameProjection } from "./frame-geometry"
import { warpFrame } from "./frame-warp"
import { adjustments, looks } from "./photo-specs"
import {
  newPhoto,
  oriented,
  textLayer,
  type Photo,
  type Layer,
} from "./photo-model"
import {
  aspect,
  centered,
  checkSize,
  clamp,
  frameBox,
  type Box,
} from "./photo-geometry"
import type { Engine } from "../types"

export async function openPhoto(file: Blob) {
  if (!file.size || file.size > 96 * 1024 * 1024)
    throw Error("Choose a nonempty image up to 96 MiB.")
  const bitmap = await createImageBitmap(file).catch(async () => {
    if (file.type === "image/svg+xml" && typeof document !== "undefined") {
      const image = new Image(),
        url = URL.createObjectURL(file)
      try {
        image.src = url
        await image.decode()
        const { naturalWidth: w, naturalHeight: h } = image
        checkSize(w, h)
        const raster = new OffscreenCanvas(w, h)
        raster.getContext("2d")!.drawImage(image, 0, 0, w, h)
        return raster.transferToImageBitmap()
      } finally {
        URL.revokeObjectURL(url)
      }
    }
    throw Error(
      "This browser could not decode the image. Try a PNG, JPEG, WebP or AVIF file.",
    )
  })
  try {
    checkSize(bitmap.width, bitmap.height)
  } catch (e) {
    bitmap.close()
    throw e
  }
  return bitmap
}

function tone(canvas: OffscreenCanvas, a: Photo["adjust"]) {
  if (!Object.values(a).some(Boolean)) return
  const { width: w, height: h } = canvas,
    c = canvas.getContext("2d")!,
    data = c.getImageData(0, 0, w, h),
    d = data.data,
    src = a.Sharpness ? d.slice() : d,
    gain = 2 ** (a.Exposure / 50),
    contrast = 1 + a.Contrast / 100
  for (let i = 0; i < d.length; i += 4) {
    const x = (i / 4) % w,
      y = Math.floor(i / 4 / w),
      l = (d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722) / 255,
      sat =
        1 +
        a.Saturation / 100 +
        (a.Vibrance / 100) *
          (1 -
            (Math.max(d[i], d[i + 1], d[i + 2]) -
              Math.min(d[i], d[i + 1], d[i + 2])) /
              255),
      light =
        a.Brightness * 1.27 + a.Highlights * l * l + a.Shadows * (1 - l) ** 2,
      vignette =
        1 -
        (a.Vignette / 200) * (((2 * x) / w - 1) ** 2 + ((2 * y) / h - 1) ** 2),
      grain = a.Grain * ((Math.imul(i + 1, 1597334677) >>> 16) / 65535 - 0.5)
    for (let k = 0; k < 3; k++) {
      const j = i + k,
        detail =
          a.Sharpness && x && y && x < w - 1 && y < h - 1
            ? ((4 * src[j] -
                src[j - 4] -
                src[j + 4] -
                src[j - w * 4] -
                src[j + w * 4]) *
                a.Sharpness) /
              100
            : 0
      const channel = (src[j] - 255 * l) * sat + 255 * l
      d[j] =
        ((channel * gain - 128) * contrast +
          128 +
          light +
          detail +
          (1 - k) * a.Temperature * 0.6 +
          (k === 1 ? -1 : 0.5) * a.Tint * 0.45) *
          vignette +
        grain
    }
  }
  c.putImageData(data, 0, 0)
}
export function basePhoto(im: ImageBitmap, p: Photo, limit = Infinity) {
  const size = oriented({ w: im.width, h: im.height }, p),
    scale = Math.min(1, limit / Math.max(size.w, size.h)),
    w = Math.max(1, Math.round(size.w * scale)),
    h = Math.max(1, Math.round(size.h * scale)),
    t = p.transform
  const canvas = new OffscreenCanvas(w, h),
    ctx = canvas.getContext("2d")!
  ctx.save()
  ctx.translate(w / 2, h / 2)
  ctx.scale(t.flipX ? -1 : 1, t.flipY ? -1 : 1)
  ctx.rotate((t.turn * Math.PI) / 2)
  const filter = [
    looks[p.filter],
    p.adjust.Blur ? "blur(" + p.adjust.Blur * scale * 0.2 + "px)" : "",
  ]
    .filter((v) => v && v !== "none")
    .join(" ")
  if (filter) ctx.filter = filter
  const iw = t.turn % 2 ? h : w,
    ih = t.turn % 2 ? w : h
  ctx.drawImage(im, -iw / 2, -ih / 2, iw, ih)
  ctx.restore()
  tone(canvas, p.adjust)
  if (!t.straighten && !t.vertical && !t.horizontal) return canvas
  const projection = frameProjection(w, h, {
    rotate: t.straighten,
    tiltX: t.vertical * 0.32,
    tiltY: t.horizontal * 0.32,
  })
  // Find the largest centered viewport whose four corners map inside the source.
  let lo = 0,
    hi = 1
  for (let i = 0; i < 18; i++) {
    const z = (lo + hi) / 2
    if (
      [-1, 1].every((s) =>
        [-1, 1].every((r) => {
          const q = projection.inverse((s * w * z) / 2, (r * h * z) / 2)
          return Math.abs(q.x) <= w / 2 && Math.abs(q.y) <= h / 2
        }),
      )
    )
      lo = z
    else hi = z
  }
  return warpFrame(canvas, {
    ...projection,
    left: 0,
    right: w,
    top: 0,
    bottom: h,
    centerX: 0,
    centerY: 0,
    inverse: (x, y) => projection.inverse(x * lo, y * lo),
  })
}

export function drawLayer(c: OffscreenCanvasRenderingContext2D, l: Layer) {
  if (l.hidden) return
  c.save()
  c.translate(l.x, l.y)
  c.rotate((l.angle * Math.PI) / 180)
  if (l.mirror) c.scale(-1, 1)
  c.strokeStyle = c.fillStyle = l.color
  c.globalAlpha = l.opacity / 100
  c.lineWidth = l.stroke
  c.lineJoin = c.lineCap = "round"
  const { w, h } = l
  if (l.kind === "Image" && l.bitmap)
    c.drawImage(l.bitmap, -w / 2, -h / 2, w, h)
  else if (l.kind === "Text") {
    c.font = (l.italic ? "italic " : "") + l.weight + " " + h + "px " + l.font
    c.textAlign = l.align
    c.textBaseline = "middle"
    const x = l.align === "left" ? -w / 2 : l.align === "right" ? w / 2 : 0
    if (l.background) {
      c.fillStyle = "#000a"
      c.fillRect(-w / 2, -h * 0.65, w, h * 1.3)
      c.fillStyle = l.color
    }
    if (l.shadow) {
      c.shadowColor = "#000a"
      c.shadowBlur = h / 12
      c.shadowOffsetY = h / 24
    }
    if (l.outline) {
      c.strokeStyle = "#111"
      c.lineWidth = h / 14
      c.strokeText(l.text, x, 0, w)
    }
    c.fillText(l.text, x, 0, w)
  } else if (l.kind === "Rectangle") c.strokeRect(-w / 2, -h / 2, w, h)
  else if (l.kind === "Ellipse") {
    c.beginPath()
    c.ellipse(0, 0, Math.abs(w) / 2, Math.abs(h) / 2, 0, 0, 2 * Math.PI)
    c.stroke()
  } else if (l.kind === "Line" || l.kind === "Arrow") {
    c.beginPath()
    c.moveTo(-w / 2, -h / 2)
    c.lineTo(w / 2, h / 2)
    if (l.kind === "Arrow") {
      const direction = Math.atan2(h, w),
        len = Math.min(Math.hypot(w, h) * 0.45, l.stroke * 5)
      for (const angle of [direction - 0.55, direction + 0.55]) {
        c.moveTo(w / 2, h / 2)
        c.lineTo(w / 2 - len * Math.cos(angle), h / 2 - len * Math.sin(angle))
      }
    }
    c.stroke()
  } else {
    if (l.kind === "Eraser") c.globalCompositeOperation = "destination-out"
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(0.001, 0.001)
    for (const pt of l.points) c.lineTo(pt.x, pt.y)
    c.stroke()
  }
  c.restore()
}
export function composite(
  base: OffscreenCanvas,
  p: Photo,
  bounds: Box,
  area: Box,
  w: number,
  h: number,
  editing = false,
) {
  checkSize(w, h)
  const result = new OffscreenCanvas(w, h),
    c = result.getContext("2d")!,
    {
      x,
      y,
      w: dw,
      h: dh,
    } = frameBox(w, h, editing ? "None" : p.frame, p.border)
  if (x || y) {
    c.fillStyle = p.mat
    c.fillRect(0, 0, w, h)
  }
  c.beginPath()
  c.roundRect(x, y, dw, dh, editing ? 0 : (Math.min(dw, dh) * p.radius) / 100)
  c.clip()
  c.imageSmoothingQuality = "high"
  const sx = base.width / bounds.w,
    sy = base.height / bounds.h
  c.drawImage(
    base,
    area.x * sx,
    area.y * sy,
    area.w * sx,
    area.h * sy,
    x,
    y,
    dw,
    dh,
  )
  if (p.layers.length) {
    const overlay = new OffscreenCanvas(w, h),
      oc = overlay.getContext("2d")!
    oc.translate(x, y)
    oc.scale(dw / area.w, dh / area.h)
    oc.translate(-area.x, -area.y)
    for (const l of p.layers) drawLayer(oc, l)
    c.drawImage(overlay, 0, 0)
  }
  return result
}
export async function encodePhoto(
  im: ImageBitmap,
  p: Photo,
  w: number,
  h: number,
  format: string,
  quality: number,
) {
  checkSize(w, h)
  const bounds = oriented({ w: im.width, h: im.height }, p),
    canvas = composite(
      basePhoto(im, p),
      p,
      { ...bounds, x: 0, y: 0 },
      p.crop,
      w,
      h,
    )
  if (format === "JPEG") {
    const c = canvas.getContext("2d")!
    c.globalCompositeOperation = "destination-over"
    c.fillStyle = "#fff"
    c.fillRect(0, 0, w, h)
  }
  const type = "image/" + format.toLowerCase(),
    blob = await canvas.convertToBlob({ type, quality: quality / 100 })
  if (blob.type !== type)
    throw Error("This browser cannot export " + format + ".")
  return blob
}
export const runPhoto: Engine = async (input, o) => {
  const im = await openPhoto(input as Blob)
  try {
    const size = { w: im.width, h: im.height },
      p = newPhoto(size)
    p.transform = {
      turn: Number(o.rotation) / 90,
      flipX: !!o.flipX,
      flipY: !!o.flipY,
      straighten: Number(o.straighten),
      vertical: Number(o.vertical),
      horizontal: Number(o.horizontal),
    }
    const bounds = oriented(size, p),
      preset = centered(bounds, aspect(String(o.ratio), bounds))
    p.crop = {
      x: o.width || o.x ? Number(o.x) : preset.x,
      y: o.height || o.y ? Number(o.y) : preset.y,
      w: Number(o.width) || preset.w,
      h: Number(o.height) || preset.h,
    }
    const { x, y, w, h } = p.crop
    if (x + w > bounds.w || y + h > bounds.h)
      throw Error("Crop must fit inside the rotated image.")
    p.filter = o.filter as Photo["filter"]
    for (const key of adjustments) p.adjust[key] = Number(o[key.toLowerCase()])
    if (o.text) p.layers.push(textLayer(p.crop, String(o.text)))
    const value = await encodePhoto(
      im,
      p,
      w,
      h,
      String(o.format),
      clamp(Number(o.quality), 1, 100),
    )
    return {
      value,
      mime: value.type,
      filename: "edited." + value.type.slice(6),
      metrics: { width: w, height: h },
    }
  } finally {
    im.close()
  }
}
