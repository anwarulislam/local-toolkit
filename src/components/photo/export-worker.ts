import { encodePhoto } from "@/core/engines/photo"
import type { Photo } from "@/core/engines/photo-model"
export type Job = {
  bitmap: ImageBitmap
  photo: Photo
  width: number
  height: number
  format: string
  quality: number
}
self.onmessage = async ({ data }: MessageEvent<Job>) => {
  const { bitmap, photo, width, height, format, quality } = data
  try {
    self.postMessage({
      blob: await encodePhoto(bitmap, photo, width, height, format, quality),
    })
  } catch (e) {
    self.postMessage({
      error: e instanceof Error ? e.message : "Image export failed.",
    })
  }
}
