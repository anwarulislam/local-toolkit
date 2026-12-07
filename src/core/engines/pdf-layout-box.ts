import { PDFName, PDFNumber, PDFArray, PDFDict, type PDFPage } from "pdf-lib"
type Box = { x: number; y: number; width: number; height: number }
export const mm = 72 / 25.4
export function visualInsets(raw: number[], rotate: number) {
  const k = (((rotate % 360) + 360) % 360) / 90
  return raw.map((_, i) => raw[(i + k) % 4])
}
export function visibleBox(p: PDFPage) {
  const box = p.getCropBox(),
    r = ((p.getRotation().angle % 360) + 360) % 360,
    swap = r % 180 !== 0
  return {
    box,
    r,
    w: swap ? box.height : box.width,
    h: swap ? box.width : box.height,
  }
}
const sizes: Record<string, [number, number]> = {
  A3: [841.89, 1190.55],
  A4: [595.28, 841.89],
  A5: [419.53, 595.28],
  Letter: [612, 792],
  Legal: [612, 1008],
  Tabloid: [792, 1224],
}
export function paperSize(
  paper: string,
  src: [number, number],
  orientation: string,
  landscape: boolean,
): [number, number] {
  const [a, b] = sizes[paper] || src,
    l = orientation === "Landscape" || (orientation === "Auto" && landscape)
  return l ? [Math.max(a, b), Math.min(a, b)] : [Math.min(a, b), Math.max(a, b)]
}
function translateAnnotations(p: PDFPage, x: number, y: number) {
  const annots = p.node.Annots()
  if (!annots) return
  const move = (a: PDFArray) => {
    for (let i = 0; i + 1 < a.size(); i += 2) {
      const u = a.lookup(i),
        v = a.lookup(i + 1)
      if (u instanceof PDFNumber && v instanceof PDFNumber) {
        a.set(i, PDFNumber.of(u.asNumber() + x))
        a.set(i + 1, PDFNumber.of(v.asNumber() + y))
      }
    }
  }
  for (let i = 0; i < annots.size(); i++) {
    const a = annots.lookup(i)
    if (!(a instanceof PDFDict)) continue
    for (const k of ["Rect", "L", "QuadPoints", "Vertices", "CL"]) {
      const arr = a.lookup(PDFName.of(k))
      if (arr instanceof PDFArray) move(arr)
    }
    const ink = a.lookup(PDFName.of("InkList"))
    if (ink instanceof PDFArray)
      for (let j = 0; j < ink.size(); j++) {
        const line = ink.lookup(j)
        if (line instanceof PDFArray) move(line)
      }
  }
}
export function refit(
  p: PDFPage,
  src: Box,
  width: number,
  height: number,
  insets: number[],
) {
  const [top, right, bottom, left] = insets,
    iw = width - left - right,
    ih = height - top - bottom
  if (iw <= 0 || ih <= 0)
    throw new Error("The margins leave no space on this page.")
  const scale = Math.min(iw / src.width, ih / src.height),
    x = left + (iw - src.width * scale) / 2 - src.x * scale,
    y = bottom + (ih - src.height * scale) / 2 - src.y * scale
  p.scaleContent(scale, scale)
  p.scaleAnnotations(scale, scale)
  p.translateContent(x, y)
  translateAnnotations(p, x, y)
  p.setMediaBox(0, 0, width, height)
  p.setCropBox(0, 0, width, height)
  for (const k of ["TrimBox", "BleedBox", "ArtBox"]) {
    const key = PDFName.of(k)
    if (p.node.has(key))
      p.node.set(key, p.doc.context.obj([0, 0, width, height]))
  }
}
export function bookletOrder(n: number): (number | null)[][] {
  const count = Math.ceil(n / 4) * 4,
    rows: (number | null)[][] = []
  for (let i = 0; i < count / 4; i++)
    for (const pair of [
      [count - 1 - 2 * i, 2 * i],
      [2 * i + 1, count - 2 - 2 * i],
    ])
      rows.push(pair.map((j) => (j < n ? j : null)))
  return rows
}
