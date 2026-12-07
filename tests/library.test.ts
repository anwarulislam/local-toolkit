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
