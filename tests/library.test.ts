import { expect, test } from "bun:test"
import {
  emptyLibrary,
  encodeLibrary,
  decodeLibrary,
  updateLibrary,
} from "../src/core/library"
test("history is bounded, deduplicated and cleared when disabled", () => {
  let l = emptyLibrary()
  for (let i = 0; i < 35; i++)
    l = updateLibrary(l, { type: "visit", id: "tool-" + i })
  l = updateLibrary(l, { type: "visit", id: "tool-20" })
  expect(l.recent).toHaveLength(30)
  expect(l.recent[0]).toBe("tool-20")
  l = updateLibrary(l, { type: "remember", value: false })
  expect(updateLibrary(l, { type: "visit", id: "tool" }).recent).toEqual([])
})
test("favorites survive serialization and data erasure resets the local model", () => {
  const l = updateLibrary(emptyLibrary(), {
    type: "star",
    id: "json-formatter",
  })
  expect(decodeLibrary(encodeLibrary(l))).toEqual(l)
  expect(updateLibrary(l, { type: "erase" })).toEqual(emptyLibrary())
  expect(decodeLibrary("corrupt")).toEqual(emptyLibrary())
})
test("revisits update the count, recency and timestamp without affecting stars", () => {
  let l = emptyLibrary()
  for (const [id, at] of [
    ["image-resize", 1],
    ["image-compress", 2],
    ["image-resize", 3],
  ] as const)
    l = updateLibrary(l, { type: "visit", id, at })
  expect(l.recent).toEqual(["image-resize", "image-compress"])
  expect(l.visits["image-resize"]).toEqual({ count: 2, at: 3 })
  l = updateLibrary(l, { type: "star", id: "image-resize" })
  expect(updateLibrary(l, { type: "clearRecent" }).favorites).toEqual([
    "image-resize",
  ])
})
test("file preferences, history bounds, eviction and stale thumbnail updates", () => {
  let l = emptyLibrary()
  for (let i = 0; i < 40; i++)
    l = updateLibrary(l, {
      type: "file",
      file: {
        at: i,
        key: "f" + i,
        name: "file" + i,
        size: 4,
        tool: "file-inspector",
      },
    })
  expect(l.files).toHaveLength(30)
  expect(l.files[0].key).toBe("f39")
  l = updateLibrary(l, {
    type: "fileDetails",
    key: "f39",
    at: 2,
    saved: true,
    thumbnail: "stale",
  })
  expect(l.files[0].thumbnail).toBeUndefined()
  l = updateLibrary(l, { type: "rememberFiles", value: false })
  expect(l.keepCopies).toBe(false)
  expect(l.files).toEqual([])
  expect(
    decodeLibrary(
      '{"version":1,"recent":["json-formatter"],"favorites":["image-resize"]}',
    ).visits["json-formatter"].count,
  ).toBe(1)
})

test("palette and sidebar settings round-trip and migrate from older libraries", () => {
  for (const palette of [
    "field",
    "iris",
    "lagoon",
    "ember",
    "tide",
    "berry",
  ] as const) {
    const l = updateLibrary(
      updateLibrary(emptyLibrary(), { type: "palette", palette }),
      { type: "collapsed", value: true },
    )
    expect(decodeLibrary(encodeLibrary(l))).toEqual(l)
  }
  expect(
    decodeLibrary('{"version":1,"theme":"dark","palette":"unknown"}'),
  ).toMatchObject({ theme: "dark", palette: "field", collapsed: false })
})
