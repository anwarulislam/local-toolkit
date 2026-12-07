import { pageList } from "./pdf-pages"
import type { Options } from "../types"
export function stampPages(value: string, count: number) {
  const s = value
    .trim()
    .replace(
      /(^|,)\s*(\d+)\s*-\s*(?=,|$)/g,
      (_m, comma, n) => comma + n + "-" + count,
    )
    .replace(/(^|,)\s*-\s*(\d+)/g, "$11-$2")
  return [...new Set(pageList(s, count))].sort((a, b) => a - b)
}
export function localDate(d: Date) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-")
}
export function stampText(
  template: string,
  o: Options,
  i: number,
  count: number,
  file: string,
  now: Date,
) {
  const iso = String(o.date || localDate(now)),
    d = new Date(iso + "T12:00:00")
  if (!Number.isFinite(d.getTime()) || localDate(d) !== iso)
    throw new Error("Enter a valid date.")
  const n = Number(o.start ?? 1) + i,
    total = Number(o.start ?? 1) + count - 1,
    tokens: Record<string, string | number> = {
      n,
      total,
      page: n,
      pages: total,
      date: d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      isodate: iso,
      time: now.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      file,
      bates:
        String(o.prefix ?? "DOC-") +
        String(n).padStart(Number(o.digits ?? 6), "0"),
    }
  return template.replace(/\{(\w+)\}/g, (v, k) => String(tokens[k] ?? v))
}
export function uprightBox(
  box: { x: number; y: number; width: number; height: number },
  rotation: number,
) {
  const r = ((rotation % 360) + 360) % 360,
    { x, y, width: w, height: h } = box
  if (![0, 90, 180, 270].includes(r))
    throw new Error("Unsupported PDF page rotation.")
  return {
    width: r % 180 ? h : w,
    height: r % 180 ? w : h,
    rotation: r,
    point: (u: number, v: number): [number, number] =>
      r === 90
        ? [x + w - v, y + u]
        : r === 180
          ? [x + w - u, y + h - v]
          : r === 270
            ? [x + v, y + h - u]
            : [x + u, y + v],
  }
}
