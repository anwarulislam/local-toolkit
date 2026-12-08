export type Point = { x: number; y: number }
export type Box = Point & { w: number; h: number }
export type Size = Pick<Box, "w" | "h">
export const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n))
export const full = ({ w, h }: Size): Box => ({ x: 0, y: 0, w, h })
export function aspect(label: string, size: Size) {
  if (label === "Free") return 0
  if (label === "Original") return size.w / size.h
  const [w, h] = label.split(":").map(Number)
  return w / h
}
export function centered(size: Size, ratio: number): Box {
  if (!ratio) return full(size)
  const w = Math.max(1, Math.min(size.w, Math.round(size.h * ratio))),
    h = Math.max(1, Math.min(size.h, Math.round(size.w / ratio)))
  return {
    x: Math.round((size.w - w) / 2),
    y: Math.round((size.h - h) / 2),
    w,
    h,
  }
}
// Anchor the opposite corner, or the opposite edge midpoint for a locked side.
export function dragCrop(
  box: Box,
  bounds: Size,
  handle: string,
  dx: number,
  dy: number,
  ratio: number,
): Box {
  if (handle === "move")
    return {
      ...box,
      x: clamp(Math.round(box.x + dx), 0, bounds.w - box.w),
      y: clamp(Math.round(box.y + dy), 0, bounds.h - box.h),
    }
  const sx = handle.includes("w") ? -1 : handle.includes("e") ? 1 : 0,
    sy = handle.includes("n") ? -1 : handle.includes("s") ? 1 : 0,
    ax = box.x + (box.w * (1 - sx)) / 2,
    ay = box.y + (box.h * (1 - sy)) / 2,
    maxW = sx < 0 ? ax : sx ? bounds.w - ax : 2 * Math.min(ax, bounds.w - ax),
    maxH = sy < 0 ? ay : sy ? bounds.h - ay : 2 * Math.min(ay, bounds.h - ay)
  let w = box.w + sx * dx,
    h = box.h + sy * dy
  if (ratio) {
    const target = !sx
      ? h * ratio
      : !sy
        ? w
        : ((w * ratio + h) * ratio) / (ratio * ratio + 1)
    w = clamp(target, Math.max(1, ratio), Math.min(maxW, maxH * ratio))
    h = w / ratio
  }
  w = clamp(Math.round(w), 1, maxW)
  h = clamp(Math.round(h), 1, maxH)
  return {
    x: clamp(Math.round(ax - (w * (1 - sx)) / 2), 0, bounds.w - w),
    y: clamp(Math.round(ay - (h * (1 - sy)) / 2), 0, bounds.h - h),
    w,
    h,
  }
}
export function checkSize(w: number, h: number) {
  if (
    !Number.isInteger(w) ||
    !Number.isInteger(h) ||
    w < 1 ||
    h < 1 ||
    w * h > 48000000 ||
    Math.max(w, h) > 16384
  )
    throw Error("Use an image up to 48 MP and 16,384 pixels per side.")
}

// Keep the photo undistorted inside the frame, including the larger bottom mat.
export function frameBox(
  w: number,
  h: number,
  frame: string,
  border: number,
): Box {
  if (frame === "None") return full({ w, h })
  const edge = (Math.min(w, h) * border) / 100,
    polaroid = frame === "Polaroid"
  const scale = Math.min(
    (w - 2 * edge) / w,
    (h - (polaroid ? 4 : 2) * edge) / h,
  )
  return {
    x: (w * (1 - scale)) / 2,
    y: (h * (1 - scale)) / (polaroid ? 4 : 2),
    w: w * scale,
    h: h * scale,
  }
}
