import { convertAudio } from "./engines/audio-convert"
import { envelope, seconds, type PCM } from "./engines/pcm"
import type { Options } from "./types"

function preview(pcm: PCM) {
  return {
    peaks: envelope(pcm, 2048),
    duration: seconds(pcm),
    rate: pcm.rate,
    channels: pcm.channels.length,
  }
}
export type Conversion = {
  blob: Blob
  original: ReturnType<typeof preview>
  output: ReturnType<typeof preview>
}
self.onmessage = async ({ data }: { data: { pcm: PCM; options: Options } }) => {
  try {
    const { pcm, blob } = await convertAudio(data.pcm, data.options)
    self.postMessage({
      blob,
      original: preview(data.pcm),
      output: preview(pcm),
    } satisfies Conversion)
  } catch (error) {
    self.postMessage({
      error:
        error instanceof Error ? error.message : "Could not convert the audio.",
    })
  }
}
