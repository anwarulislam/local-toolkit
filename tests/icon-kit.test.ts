import { test, expect } from "bun:test"
import { runTool, describeTool } from "../src/core"
import { icoBytes } from "../src/core/engines/icon-kit"
import {
  selectedIcons,
  iconManifest,
  iconIds,
} from "../src/core/engines/icon-kit-specs"
test("ICO header, offsets and 256 pixel sentinel preserve payloads", () => {
  const data = icoBytes([
    { size: 16, bytes: new Uint8Array([1, 2, 3]) },
    { size: 256, bytes: new Uint8Array([4, 5]) },
  ])
  const view = new DataView(data.buffer)
  expect(Array.from(data.subarray(0, 6))).toEqual([0, 0, 1, 0, 2, 0])
  for (const [offset, size, length, start] of [
    [6, 16, 3, 38],
    [22, 0, 2, 41],
  ]) {
    expect(data[offset]).toBe(size)
    expect(data[offset + 1]).toBe(size)
    expect(view.getUint16(offset + 6, true)).toBe(32)
    expect(view.getUint32(offset + 8, true)).toBe(length)
    expect(view.getUint32(offset + 12, true)).toBe(start)
  }
  expect(Array.from(data.subarray(38))).toEqual([1, 2, 3, 4, 5])
  expect(selectedIcons("256,16,32,16")).toEqual([16, 32, 256])
  for (const s of ["", "33", "-16", "16,xyz"])
    expect(() => selectedIcons(s)).toThrow()
})
test("manifest includes matching Android and maskable entries", () => {
  const m = JSON.parse(iconManifest('A "site"', "#123456"))
  expect(m.name).toBe('A "site"')
  expect(m.icons.map((i: { src: string }) => i.src)).toEqual([
    "/android-chrome-192x192.png",
    "/android-chrome-512x512.png",
    "/maskable-512x512.png",
  ])
  expect(m.icons[2].purpose).toBe("maskable")
})
test("icon tools reject invalid input before painting", async () => {
  for (const id of iconIds) expect(describeTool(id).browser).toBe(true)
  await expect(runTool("text-favicon", "", { text: " " })).rejects.toThrow(
    "letter",
  )
  await expect(runTool("favicon-generator")).rejects.toThrow("Open an image")
  await expect(
    runTool("app-icon-generator", "", { bg: "red" }),
  ).rejects.toThrow("hex")
  await expect(runTool("image-to-ico", "", { sizes: "12" })).rejects.toThrow(
    "ICO",
  )
})
