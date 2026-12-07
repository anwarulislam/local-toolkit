import { numeric, select, toggle, type Spec } from "../types"
export const captureIds = [
    "screen-recorder",
    "webcam-recorder",
    "voice-recorder",
    "webcam-photo",
  ],
  captureModes = ["Screen", "Webcam", "Voice", "Photo"]
export const captureSpecs: Spec[] = captureIds.map((id, i) => ({
  id,
  input: "none",
  browser: true,
  accept: "",
  fields: [
    select("mode", "Source", captureModes, captureModes[i]),
    toggle("microphone", "Record microphone", true),
    toggle("system", "Include tab/system audio", true),
    toggle("mirror", "Mirror preview", true),
    { type: "text", key: "device", label: "Microphone device ID", initial: "" },
    numeric("seconds", "Recording duration in seconds", 0.1, 3600, 0.1, 5),
  ],
}))
