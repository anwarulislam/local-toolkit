import { unpackGif, runGif } from "./engines/gif"
self.onmessage = async ({ data }) => {
  try {
    if (data.id === "gif-frames")
      self.postMessage({ g: await unpackGif(data.input) })
    else
      self.postMessage({
        r: await runGif(data.input, data.o, data.id, {
          onItem: (i) => self.postMessage({ progress: i.name }),
        }),
      })
  } catch (e) {
    self.postMessage({
      error: e instanceof Error ? e.message : "Could not process the GIF.",
    })
  }
}
