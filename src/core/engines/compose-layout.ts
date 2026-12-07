import type { Options } from "../types"
export type Size = { w: number; h: number }
export type Placed = Size & { x: number; y: number }
export function arrange(sizes: Size[], o: Options) {
  const vert = o.layout === "Stacked",
    cross = sizes.map((s) => (vert ? s.w : s.h)),
    target = o.match ? Math.min(...cross) : Math.max(...cross),
    gap = Number(o.gap),
    fraction =
      o.align === "Center"
        ? 0.5
        : ["Right", "Bottom"].includes(String(o.align))
          ? 1
          : 0
  let along = 0
  const rects = sizes.map((s) => {
    const z = o.match ? target / (vert ? s.w : s.h) : 1,
      w = Math.max(1, Math.round(s.w * z)),
      h = Math.max(1, Math.round(s.h * z)),
      q = Math.round((target - (vert ? w : h)) * fraction),
      p = { x: vert ? q : along, y: vert ? along : q, w, h }
    along += (vert ? h : w) + gap
    return p
  })
  return {
    w: vert ? target : along - gap,
    h: vert ? along - gap : target,
    rects,
  }
}
export function contactLayout(n: number, o: Options) {
  const cols = Number(o.cols),
    cell = Number(o.cell),
    gap = Number(o.gap),
    caption = o.labels ? Math.round(cell * 0.12) + 8 : 0,
    title = o.title ? Math.round(cell * 0.3) + gap : 0,
    rows = Math.ceil(n / cols)
  return {
    w: cell * cols + (cols + 1) * gap,
    h: rows * (cell + caption) + (rows + 1) * gap + title,
    caption,
    title,
    rects: Array.from({ length: n }, (_, i) => ({
      x: gap + (i % cols) * (cell + gap),
      y: gap + title + Math.floor(i / cols) * (cell + caption + gap),
      w: cell,
      h: cell,
    })),
  }
}
export function spriteLayout(sizes: Size[], o: Options) {
  const pad = Number(o.gap),
    mw = Math.max(...sizes.map((s) => s.w)),
    mh = Math.max(...sizes.map((s) => s.h)),
    cols = Number(o.cols) || Math.ceil(Math.sqrt(sizes.length))
  if (o.layout === "Uniform grid")
    return {
      w: cols * (mw + pad) + pad,
      h: Math.ceil(sizes.length / cols) * (mh + pad) + pad,
      rects: sizes.map((s, i) => ({
        ...s,
        x: pad + (i % cols) * (mw + pad),
        y: pad + Math.floor(i / cols) * (mh + pad),
      })),
    }
  const limit = Math.max(
      mw + pad * 2,
      Math.ceil(
        Math.sqrt(sizes.reduce((v, s) => v + (s.w + pad) * (s.h + pad), 0)),
      ),
    ),
    rects: Placed[] = Array(sizes.length)
  let x = pad,
    y = pad,
    row = 0,
    w = 0
  for (const { s, i } of sizes
    .map((s, i) => ({ s, i }))
    .sort((a, b) => b.s.h - a.s.h)) {
    if (x > pad && x + s.w + pad > limit) {
      x = pad
      y += row + pad
      row = 0
    }
    rects[i] = { ...s, x, y }
    x += s.w + pad
    w = Math.max(w, x)
    row = Math.max(row, s.h)
  }
  return { w, h: y + row + pad, rects }
}
export function tileLayout(w: number, h: number, cols: number, rows: number) {
  if (cols > w || rows > h)
    throw new Error(
      "Use fewer tiles than the image has pixels in each direction.",
    )
  return Array.from({ length: cols * rows }, (_, i) => {
    const col = i % cols,
      row = Math.floor(i / cols),
      x = Math.floor((col * w) / cols),
      y = Math.floor((row * h) / rows)
    return {
      x,
      y,
      w: Math.floor(((col + 1) * w) / cols) - x,
      h: Math.floor(((row + 1) * h) / rows) - y,
      row: row + 1,
      col: col + 1,
    }
  })
}
