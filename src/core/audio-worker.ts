import { applyAudioEffect } from "./engines/audio-fx"
import { envelope, seconds, wavBytes, type PCM } from "./engines/pcm"
import type { Options } from "./types"
self.onmessage = ({ data }: { data: { a: PCM; o: Options } }) => {
  try {
    const a = applyAudioEffect(data.a, data.o),
      bytes = wavBytes(a, String(data.o.depth))
    self.postMessage({
      blob: new Blob([bytes], { type: "audio/wav" }),
      peaks: envelope(a, 1024),
      duration: seconds(a),
      channels: a.channels.length,
      rate: a.rate,
    })
  } catch (e) {
    self.postMessage({
      error: e instanceof Error ? e.message : "Audio processing failed.",
    })
  }
}
