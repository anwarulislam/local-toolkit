export type VideoInfo = { width: number; height: number; duration: number }
export function metadata(v: HTMLVideoElement): VideoInfo {
  if (!v.videoWidth || !Number.isFinite(v.duration) || v.duration <= 0)
    throw new Error(
      "The browser could not read the video duration or dimensions.",
    )
  return { width: v.videoWidth, height: v.videoHeight, duration: v.duration }
}
export function waitMedia(
  v: HTMLMediaElement,
  event: string,
  go: () => void,
  signal?: AbortSignal,
) {
  return new Promise<void>((resolve, reject) => {
    const clean = () => {
        clearTimeout(timer)
        v.removeEventListener(event, ok)
        v.removeEventListener("error", fail)
        signal?.removeEventListener("abort", fail)
      },
      ok = () => {
        clean()
        resolve()
      },
      fail = () => {
        clean()
        reject(
          signal?.aborted
            ? new DOMException("Export cancelled.", "AbortError")
            : new Error("The browser could not decode this video."),
        )
      },
      timer = setTimeout(fail, 12000)
    v.addEventListener(event, ok, { once: true })
    v.addEventListener("error", fail, { once: true })
    signal?.addEventListener("abort", fail, { once: true })
    if (signal?.aborted) {
      fail()
      return
    }
    try {
      go()
    } catch {
      fail()
    }
  })
}
export async function openVideo(file: Blob, signal?: AbortSignal) {
  if (typeof document === "undefined")
    throw new Error("This operation needs a browser video decoder.")
  const v = document.createElement("video"),
    url = URL.createObjectURL(file),
    close = () => {
      v.pause()
      v.removeAttribute("src")
      v.load()
      URL.revokeObjectURL(url)
    }
  v.playsInline = true
  v.preload = "auto"
  v.muted = true
  try {
    await waitMedia(
      v,
      "loadeddata",
      () => {
        v.src = url
        v.load()
      },
      signal,
    )
    return { v, info: metadata(v), close }
  } catch (e) {
    close()
    throw e
  }
}
export async function seekVideo(
  v: HTMLVideoElement,
  t: number,
  signal?: AbortSignal,
) {
  const pos = Math.min(Math.max(0, v.duration - 0.001), Math.max(0, t))
  if (Math.abs(pos - v.currentTime) < 0.00001 && v.readyState >= 2) return
  await waitMedia(
    v,
    "seeked",
    () => {
      v.currentTime = pos
    },
    signal,
  )
}
