import { select, numeric, toggle, type Options, type Spec } from "../types"
export const effectIds = [
  "audio-speed",
  "audio-tempo",
  "audio-pitch",
  "reverse-audio",
  "normalize-audio",
  "remove-silence",
  "stereo-to-mono",
  "audio-converter",
]
export const audioEffects = [
  "Speed",
  "Tempo (keep pitch)",
  "Pitch",
  "Reverse",
  "Normalize",
  "Remove silence",
  "Channels",
  "Convert / resample",
]
export const chanModes = [
    "Mix to mono",
    "Mono → stereo",
    "Swap L/R",
    "Left only",
    "Right only",
  ],
  depths = ["16-bit", "24-bit", "32-bit float"],
  rates = [
    "Original",
    "8000",
    "16000",
    "22050",
    "32000",
    "44100",
    "48000",
    "96000",
  ]
export const audioAccept =
  "audio/*,.wav,.mp3,.m4a,.ogg,.flac,.aif,.aiff,.aac,.opus,.webm"
export const formats = ["WAV", "MP3", "FLAC", "M4A", "OGG"]
export const bitrates = ["96", "128", "192", "256", "320"]
export const layouts = ["Original", "Mono", "Stereo"]
export const audioPairs = formats.flatMap((from) =>
  formats
    .filter((to) => from !== to)
    .map((to) => ({ id: (from + "-to-" + to).toLowerCase(), from, to })),
)
export const converterAccept = audioAccept + ",video/*,.mp4,.mov,.mkv"
export const lossyRates = ["Original", "32000", "44100", "48000"]
export const audioFxSpecs: Spec[] = [
  ...effectIds,
  ...audioPairs.map((pair) => pair.id),
].map((id, i) => {
  const pair = audioPairs.find((item) => item.id === id)
  const converter = id === "audio-converter" || !!pair
  return {
    id,
    input: "file",
    browser: true,
    accept: pair
      ? "." + pair.from.toLowerCase()
      : converter
        ? converterAccept
        : audioAccept,
    fields: [
      select(
        "effect",
        "Effect",
        audioEffects,
        audioEffects[i] ?? audioEffects[7],
      ),
      numeric("speed", "Speed (pitch changes too)", 0.25, 4, 0.05, 1.25),
      numeric("tempo", "Tempo (pitch stays the same)", 0.25, 4, 0.05, 1.25),
      numeric("pitch", "Pitch shift (length stays the same)", -12, 12, 0.5, 2),
      numeric("peak", "Target peak", -12, 0, 0.5, -1),
      numeric("floor", "Silence below", -70, -20, 1, -45),
      numeric("pause", "Shorten pauses longer than", 0.2, 3, 0.1, 0.6),
      toggle("edges", "Only trim the start and end"),
      select("channels", "Channels", chanModes),
      select("rate", "Sample rate", rates),
      select("depth", "WAV bit depth", depths),
      ...(converter
        ? [
            select("format", "Output format", formats, pair?.to ?? "WAV"),
            select("layout", "Output channels", layouts),
            select("bitrate", "Bitrate (kbps)", bitrates, "192"),
            numeric("quality", "Vorbis quality", 0, 10, 1, 6),
          ]
        : []),
    ],
  }
})
export const effectSuffix = [
  "speed",
  "tempo",
  "pitch",
  "reverse",
  "normalize",
  "silence",
  "channels",
  "convert",
]
export function convertedName(name: string, o: Options) {
  const ext = String(o.format).toLowerCase()
  const suffix = effectSuffix[audioEffects.indexOf(String(o.effect))]
  const original = name.replace(/\.[^.]+$/, "") || "audio"
  return (
    original +
    (suffix !== "convert" ||
    name.toLowerCase().endsWith("." + ext) ||
    ext === "wav"
      ? "-" + suffix
      : "") +
    "." +
    ext
  )
}
