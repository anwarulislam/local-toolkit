import type { Job } from "./export-worker"
// Clone the bitmaps so editing can continue while an export is running.
export function renderPhoto(job: Job, signal?: AbortSignal): Promise<Blob> {
  return new Promise((resolve, reject) => {
    signal?.throwIfAborted()
    const worker = new Worker(new URL("./export-worker.ts", import.meta.url))
    function finish() {
      signal?.removeEventListener("abort", abort)
      worker.terminate()
    }
    function abort() {
      finish()
      reject(new DOMException("Export canceled", "AbortError"))
    }
    signal?.addEventListener("abort", abort, { once: true })
    worker.onmessage = ({ data }) => {
      finish()
      if (data.error) reject(Error(data.error))
      else resolve(data.blob)
    }
    worker.onerror = () => {
      finish()
      reject(Error("Unable to render the image. Try a smaller output size."))
    }
    try {
      worker.postMessage(job)
    } catch (e) {
      finish()
      reject(e)
    }
  })
}
