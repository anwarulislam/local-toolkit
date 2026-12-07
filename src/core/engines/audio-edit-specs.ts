import { numeric, select, type Spec } from "../types"
import { audioAccept } from "./audio-fx-specs"
export const selectionIds = [
  "audio-trimmer",
  "audio-volume",
  "audio-fade",
  "extract-audio",
]
export const trackAccept = audioAccept + ",video/*,.mp4,.mov,.mkv"
export const joinModes = ["Silence gap", "Crossfade"]
export const audioEditSpecs: Spec[] = [
  ...selectionIds.map((id): Spec => ({
    id,
    input: "file",
    browser: true,
    accept: trackAccept,
    fields: [
      numeric("start", "Start (s)", 0, 86400, 0.001, 0),
      numeric(
        "end",
        "End (s), zero uses the full duration",
        0,
        86400,
        0.001,
        0,
      ),
      numeric("fadeIn", "Fade in", 0, 43200, 0.001, 0),
      numeric("fadeOut", "Fade out", 0, 43200, 0.001, 0),
      numeric("volume", "Volume", -24, 12, 0.5, 0),
    ],
  })),
  {
    id: "audio-joiner",
    input: "files",
    browser: true,
    accept: trackAccept,
    fields: [
      select("mode", "Transition", joinModes),
      numeric("gap", "Gap or crossfade (s)", 0, 5, 0.1, 0.5),
    ],
  },
]
