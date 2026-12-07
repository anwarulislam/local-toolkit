import { select, numeric, type Spec } from "../types"
export const videoAccept = "video/*,.mp4,.webm,.mov,.m4v,.ogv,.mkv",
  frameModes = ["Current frame", "Many frames", "Thumbnail sheet"],
  frameIds = ["video-inspector", "video-frames", "video-thumbnails"]
export const videoFrameSpecs: Spec[] = frameIds.map((id, i) => ({
  id,
  input: "file",
  browser: true,
  accept: videoAccept,
  fields: [
    select(
      "mode",
      "Capture",
      frameModes,
      i === 2 ? frameModes[2] : frameModes[0],
    ),
    select("format", "Image format", ["JPEG", "PNG"]),
    numeric("time", "Frame time (s)", 0, 86400, 0.001, 0),
    numeric("frames", "Frames", 2, 300, 1, 12),
    numeric("columns", "Columns", 1, 10, 1, 4),
  ],
}))
