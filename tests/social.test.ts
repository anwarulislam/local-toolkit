import { test, expect } from "bun:test"
import { runTool } from "../src/core"
import { splitThread } from "../src/core/engines/social"
test("caption spacing, punctuation, preserved accents and tag order", async () => {
  const input = "  Café  ☕️  #été\r\n\r\n#Été  #Design"
  expect(
    (
      await runTool("caption-formatter", input, {
        move: true,
        separator: "Dots",
      })
    ).value,
  ).toBe("Café ☕️\n.\n#été #Design")
  expect(
    (await runTool("line-break-formatter", "x\n  \n y", { blank: false }))
      .value,
  ).toBe("x\ny")
  expect(
    (
      await runTool(
        "hashtag-formatter",
        "café culture, CAFE\u0301 Culture, #Open #Source",
      )
    ).value,
  ).toBe("#CaféCulture #Open #Source")
})
test("numbered posts cross 9 to 10 without losing text or splitting a grapheme", () => {
  const input = ("👩🏽‍🚀".repeat(20) + "\n one two. ").repeat(8)
  const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" })
  for (const style of ["1/5", "(1/5)", "None"]) {
    const posts = splitThread(input, 18, style)
    expect(posts.length).toBeGreaterThan(9)
    expect(
      posts
        .map((v) => (style === "None" ? v : v.replace(/ \(?\d+\/\d+\)?$/u, "")))
        .join(""),
    ).toBe(input)
    for (const p of posts)
      expect([...segmenter.segment(p)].length).toBeLessThanOrEqual(18)
  }
  expect(splitThread("👩🏽‍🚀", 10, "1/5")).toEqual(["👩🏽‍🚀"])
})
