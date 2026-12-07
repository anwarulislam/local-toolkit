import { numeric, select, type Field, type Spec } from "../types"
const hz = (key: string, label: string, value: number) =>
  numeric(key, label, 1, 22000, 1, value)
const base = hz("frequency", "Frequency (Hz)", 440)
const instruments: Record<string, Field[]> = {
  "tone-generator": [
    base,
    select("wave", "Waveform", ["Sine", "Square", "Sawtooth", "Triangle"]),
  ],
  "noise-generator": [
    select("color", "Noise color", ["White", "Pink", "Brown"]),
    numeric("seed", "Random seed", 1, 2147483646, 1, 1),
  ],
  "frequency-sweep": [hz("start", "From (Hz)", 80), hz("end", "To (Hz)", 2000)],
  "binaural-beats": [
    base,
    numeric("offset", "Right channel offset (Hz)", 1, 40, 1, 10),
  ],
  "dtmf-generator": [
    {
      type: "text",
      key: "digits",
      label: "Digits (0–9, A–D, * or #)",
      initial: "123#",
    },
  ],
  metronome: [
    numeric("tempo", "Tempo (BPM)", 30, 260, 1, 120),
    numeric("beats", "Beats per bar", 2, 7, 1, 4),
  ],
}
export const mediaSpecs: Spec[] = Object.entries(instruments).map(
  ([id, fields]) => ({
    id,
    input: "none",
    accept: "",
    fields: [
      ...fields,
      numeric("volume", "Volume (%)", 1, 100, 1, 10),
      ...(id === "dtmf-generator"
        ? []
        : [numeric("duration", "Duration (seconds)", 1, 300, 1, 3)]),
    ],
    note: "Generate a 48 kHz WAV locally. Start playback at low device volume.",
  }),
)
