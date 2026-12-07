import { select, numeric, toggle, type Spec, type Options } from "../types"
import { videoAccept } from "./video-frames-specs"
export const videoEditIds = [
  "video-trim",
  "video-crop",
  "video-compress",
  "video-resize",
  "mute-video",
  "video-rotate",
  "video-speed",
  "video-converter",
]
export const crops = ["Original", "1:1", "9:16", "4:5", "16:9", "4:3"],
  turns = ["0°", "90° ↻", "180°", "90° ↺"],
  formats = ["WEBM", "MP4"]
export const videoEditSpecs: Spec[] = videoEditIds.map((id) => {
  const small = id === "video-compress" || id === "video-resize"
  return {
    id,
    input: "file",
    accept: videoAccept,
    browser: true,
    fields: [
      numeric("start", "Start", 0, 86400, 0.001, 0),
      numeric("end", "End", 0, 86400, 0.001, 0),
      select("crop", "Crop", crops, id === "video-crop" ? "1:1" : "Original"),
      numeric("x", "Horizontal position", 0, 100, 1, 50),
      numeric("y", "Vertical position", 0, 100, 1, 50),
      select(
        "rotate",
        "Rotate",
        turns,
        id === "video-rotate" ? turns[1] : turns[0],
      ),
      toggle("flipX", "Flip horizontal"),
      toggle("flipY", "Flip vertical"),
      numeric("speed", "Speed", 0.25, 4, 0.25, id === "video-speed" ? 2 : 1),
      numeric("size", "Size", 20, 100, 5, small ? 50 : 100),
      select(
        "quality",
        "Quality",
        ["High", "Medium", "Small file"],
        small ? "Medium" : "High",
      ),
      select("fps", "Frame rate", ["24", "30", "60"], "30"),
      toggle("mute", "Remove audio"),
      select("format", "Format", formats),
    ],
    sections: [
      { title: "Trim", keys: ["start", "end"] },
      { title: "Crop", keys: ["crop", "x", "y"] },
      { title: "Rotate & speed", keys: ["rotate", "flipX", "flipY", "speed"] },
      { title: "Output", keys: ["size", "quality", "fps", "mute", "format"] },
    ],
  }
})
export function videoBox(w: number, h: number, o: Options) {
  const [rw, rh] = String(o.crop).split(":").map(Number),
    ratio = o.crop === "Original" ? w / h : rw / rh,
    cw = Math.min(w, Math.round(h * ratio)),
    ch = Math.min(h, Math.round(w / ratio)),
    angle = turns.indexOf(String(o.rotate)) * 90,
    rot = angle % 180 !== 0,
    scale = Number(o.size) / 100,
    even = (n: number) => Math.max(2, Math.round(n / 2) * 2)
  return {
    x: Math.round(((w - cw) * Number(o.x)) / 100),
    y: Math.round(((h - ch) * Number(o.y)) / 100),
    cw,
    ch,
    angle,
    width: even((rot ? ch : cw) * scale),
    height: even((rot ? cw : ch) * scale),
  }
}
export function recordingType(format: string, hasAudio = true) {
  if (typeof MediaRecorder === "undefined") return ""
  const prefix = format === "MP4" ? "video/mp4" : "video/webm",
    codecs = format === "MP4" ? ["avc1.42E01E", "avc1", "vp9"] : ["vp9", "vp8"],
    ac = format === "MP4" ? "mp4a.40.2" : "opus"
  return (
    [
      ...codecs.map(
        (c) => prefix + ";codecs=" + c + (hasAudio ? "," + ac : ""),
      ),
      prefix,
    ].find((t) => MediaRecorder.isTypeSupported(t)) || ""
  )
}
