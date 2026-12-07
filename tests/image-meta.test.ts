import { test, expect } from "bun:test"
import { unzipSync } from "fflate"
import { runTool } from "../src/core"
import { cleanPhoto, inspectPhoto } from "../src/core/engines/image-meta"
import { stripTags } from "../src/core/engines/strip-image-tags"
test("JPEG cleanup preserves scan bytes and orientation, removes identifying tags, and names duplicates safely", async () => {
  const file = new File(
      [
        await Bun.file(
          new URL("./fixtures/tagged-photo.jpg", import.meta.url),
        ).arrayBuffer(),
      ],
      "test.jpg",
      { type: "image/jpeg" },
    ),
    r = await cleanPhoto(file),
    after = new Uint8Array(await r.value.arrayBuffer()),
    info = await inspectPhoto(after)
  expect(r.report.groups["Software & author"].Artist).toBe("Fixture Author")
  expect(info.groups["Software & author"]).toBeUndefined()
  expect(info.orientation).toBe(6)
  expect(info.width).toBe(160)
  expect(r.value.size).toBeLessThan(file.size)
  const a = new Uint8Array(await file.arrayBuffer()),
    scan = (v: Uint8Array) =>
      v.slice(v.findIndex((x, i) => x === 255 && v[i + 1] === 218))
  expect(after.includes(0)).toBeTruthy()
  expect(scan(after)).toEqual(scan(a))
  expect(stripTags(after, 6)?.bytes).toEqual(after)
  const z = await runTool("exif-remover", [file, file])
  expect(
    Object.keys(
      unzipSync(new Uint8Array(await (z.value as Blob).arrayBuffer())),
    ),
  ).toEqual(["test-clean.jpg", "test-clean (2).jpg"])
})
test("PNG text and WebP XMP are removed without changing original compressed image chunks", async () => {
  const png = await Bun.file(
      new URL("./fixtures/metadata-base.png", import.meta.url),
    ).bytes(),
    web = await Bun.file(
      new URL("./fixtures/metadata-base.webp", import.meta.url),
    ).bytes(),
    text = new TextEncoder().encode("Author\0Fixture Author"),
    textChunk = new Uint8Array(12 + text.length)
  new DataView(textChunk.buffer).setUint32(0, text.length)
  textChunk.set(new TextEncoder().encode("tEXt"), 4)
  textChunk.set(text, 8)
  const join = (a: Uint8Array[]) => new Uint8Array(Buffer.concat(a)),
    p = join([png.subarray(0, 33), textChunk, png.subarray(33)])
  expect(stripTags(p)!.bytes).toEqual(stripTags(png)!.bytes)
  const xt = new TextEncoder().encode("XMP "),
    seg = new Uint8Array(8 + text.length + (text.length % 2))
  seg.set(xt)
  new DataView(seg.buffer).setUint32(4, text.length, true)
  seg.set(text, 8)
  const w = join([web, seg])
  new DataView(w.buffer).setUint32(4, w.length - 8, true)
  expect(stripTags(w)!.bytes).toEqual(stripTags(web)!.bytes)
})
