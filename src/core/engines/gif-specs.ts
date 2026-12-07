import { select, numeric, toggle, type Spec } from "../types"
import { videoAccept } from "./video-frames-specs"
export const gifMakerIds = ["gif-maker", "gif-maker-media"],
  imageAccept = "image/*,.png,.jpg,.jpeg,.webp,.avif,.gif,.bmp"
export const gifSpecs: Spec[] = [
  ...gifMakerIds.map((id): Spec => ({
    id,
    input: "files",
    browser: true,
    accept: imageAccept,
    fields: [
      numeric("delay", "Frame duration", 20, 3000, 10, 500),
      toggle("loop", "Loop forever", true),
      numeric("width", "Width", 80, 1200, 10, 480),
      select("fit", "Fit", ["Fit", "Fill"]),
      select("colors", "Colors", ["64", "128", "256"], "256"),
    ],
    sections: [
      { title: "Timing", keys: ["delay", "loop"] },
      { title: "Size", keys: ["width", "fit", "colors"] },
    ],
  })),
  {
    id: "gif-frames",
    input: "file",
    browser: true,
    accept: "image/gif,.gif",
    fields: [],
  },
  {
    id: "video-to-gif",
    input: "file",
    browser: true,
    accept: videoAccept,
    fields: [
      numeric("start", "Start (seconds)", 0, 86400, 0.001, 0),
      numeric("length", "Length", 0, 20, 0.001, 3),
      numeric("fps", "Frame rate", 4, 25, 1, 12),
      numeric("width", "Width", 1, 1200, 1, 480),
      select("colors", "Colors", ["256", "128", "64"]),
      toggle("loop", "Loop forever", true),
    ],
  },
]
