import { numeric, select, type Spec } from "../types"
import { audioAccept } from "./audio-fx-specs"
export const analysisIds = [
    "audio-inspector",
    "audio-waveform",
    "audio-spectrogram",
  ],
  scales = ["Logarithmic", "Linear"],
  resolutions = ["Fast", "Balanced", "Fine"]
export const audioAnalysisSpecs: Spec[] = analysisIds.map((id) => ({
  id,
  input: "file",
  browser: true,
  accept: audioAccept,
  fields:
    id === "audio-spectrogram"
      ? [
          select("scale", "Frequency scale", scales),
          select("resolution", "Resolution", resolutions, "Balanced"),
          numeric("floor", "Noise floor", -140, -30, 1, -90),
        ]
      : id === "audio-waveform"
        ? [
            {
              type: "text",
              key: "color",
              label: "Waveform color",
              initial: "#111111",
            },
            {
              type: "text",
              key: "background",
              label: "Background",
              initial: "#ffffff",
            },
          ]
        : [],
}))
