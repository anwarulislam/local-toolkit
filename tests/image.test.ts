import { test, expect } from "bun:test"
import { dimensions, detectImage } from "../src/core/engines/image"
import { runTool } from "../src/core"
test("computes bounded dimensions without unintended upscaling during compression", () => {
  expect(dimensions(2000, 1000, { limit: "800" })).toEqual({
    width: 800,
    height: 400,
  })
  expect(dimensions(200, 100, { limit: "800" })).toEqual({
    width: 200,
    height: 100,
  })
  expect(dimensions(10, 20, { mode: "Percentage", percent: 50 })).toEqual({
    width: 5,
    height: 10,
  })
  expect(() => dimensions(16000, 16000, {})).toThrow("limit")
})
test("rejects unknown file signatures and invalid options before decoding", async () => {
  expect(detectImage(new Uint8Array([255, 216, 255]))).toBe("jpeg")
  await expect(
    runTool("image-compress", new Blob(["plain text"])),
  ).rejects.toThrow("supported")
  await expect(
    runTool("png-to-jpg", new Blob([new Uint8Array([255, 216, 255])])),
  ).rejects.toThrow("PNG")
  await expect(
    runTool("image-compress", new Blob(["x"]), { quality: 101 }),
  ).rejects.toThrow("Quality")
})
test("pixel presets set both dimensions while fit preserves source proportions", () => {
  expect(
    dimensions(960, 540, { mode: "Pixels", width: 512, height: 512 }),
  ).toEqual({ width: 512, height: 512 })
  expect(
    dimensions(960, 540, { mode: "Fit inside", width: 512, height: 512 }),
  ).toEqual({ width: 512, height: 288 })
  expect(() =>
    dimensions(960, 540, { mode: "Pixels", width: 8192, height: 8192 }),
  ).toThrow("limit")
})
