import { renderPlot } from "./engines/audio-analysis"
self.onmessage = async ({ data }) => {
  try {
    self.postMessage(await renderPlot(data.a, data.id, data.o))
  } catch (e) {
    self.postMessage({
      error: e instanceof Error ? e.message : "Could not draw the audio.",
    })
  }
}
