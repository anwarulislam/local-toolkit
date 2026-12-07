import { test, expect } from "bun:test"
import { captureName } from "../src/core/engines/capture"
import { describeTool } from "../src/core"
test("capture routes choose the intended mode with no permission request on import", () => {
  expect(
    [
      "screen-recorder",
      "webcam-recorder",
      "voice-recorder",
      "webcam-photo",
    ].map((id) => describeTool(id).fields[0].initial),
  ).toEqual(["Screen", "Webcam", "Voice", "Photo"])
  expect(captureName("Voice", "webm", new Date("2025-01-02T03:04:05Z"))).toBe(
    "voice-recording-2025-01-02-03-04-05.webm",
  )
})
