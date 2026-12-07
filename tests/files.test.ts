import { test, expect } from "bun:test"
import { runTool } from "../src/core"
const a = new File(["abc"], "same.txt"),
  b = new File(["abc"], "same.txt")
const report = async (id: string, input: Blob | Blob[]) =>
  JSON.parse(String((await runTool(id, input)).value))
test("checks content and handles identical and different files", async () => {
  expect((await runTool("file-hash", a)).value).toBe(
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  )
  expect(await report("file-compare", [a, b])).toMatchObject({
    identical: true,
  })
  expect(
    await report("file-compare", [a, new File(["abd!"], "other")]),
  ).toMatchObject({ firstDifference: 2, differingBytes: 2 })
  expect((await report("duplicate-files", [a, b]))[0].files).toEqual([
    "same.txt",
    "same.txt",
  ])
  expect((await runTool("hex-viewer", a)).value).toContain("61 62 63")
  expect((await report("file-inspector", a)).detectedMime).toBe("unknown")
})
test("archive creation preserves duplicate basenames and the browser reads its manifest", async () => {
  const blob = (await runTool("zip-create", [a, b])).value as Blob
  const entries = await report("zip-browser", blob)
  expect(entries.map((x: { name: string }) => x.name)).toEqual([
    "same.txt",
    "2-same.txt",
  ])
  expect((await report("file-type-detector", blob)).detectedMime).toBe(
    "application/zip",
  )
})
