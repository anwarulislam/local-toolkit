import type { frameProjection } from "./frame-geometry"
// A tilted plane maps to a quadrilateral. Sample its inverse in premultiplied alpha to keep transparent corners clean.
export function warpFrame(
  layer: OffscreenCanvas,
  p: ReturnType<typeof frameProjection>,
) {
  const w = Math.max(1, Math.ceil(p.right - p.left)),
    h = Math.max(1, Math.ceil(p.bottom - p.top)),
    result = new OffscreenCanvas(w, h),
    c = result.getContext("2d")!,
    src = layer
      .getContext("2d")!
      .getImageData(0, 0, layer.width, layer.height).data,
    dst = c.createImageData(w, h),
    sw = layer.width,
    sh = layer.height
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const pt = p.inverse(
          x + 0.5 - w / 2 + p.centerX,
          y + 0.5 - h / 2 + p.centerY,
        ),
        u = pt.x + sw / 2 - 0.5,
        v = pt.y + sh / 2 - 0.5
      if (u < -1 || v < -1 || u >= sw || v >= sh) continue
      const x0 = Math.floor(u),
        y0 = Math.floor(v),
        fx = u - x0,
        fy = v - y0,
        off = (y * w + x) * 4
      let a = 0,
        r = 0,
        g = 0,
        b = 0
      for (let dy = 0; dy < 2; dy++)
        for (let dx = 0; dx < 2; dx++) {
          const xx = x0 + dx,
            yy = y0 + dy
          if (xx < 0 || yy < 0 || xx >= sw || yy >= sh) continue
          const i = (yy * sw + xx) * 4,
            weight = (dx ? fx : 1 - fx) * (dy ? fy : 1 - fy) * src[i + 3]
          a += weight
          r += src[i] * weight
          g += src[i + 1] * weight
          b += src[i + 2] * weight
        }
      if (a) {
        dst.data[off] = r / a
        dst.data[off + 1] = g / a
        dst.data[off + 2] = b / a
        dst.data[off + 3] = a
      }
    }
  c.putImageData(dst, 0, 0)
  return result
}
