import { expect, test } from "bun:test"
import { runTool } from "../src/core"
test("cleaner composes line and content choices, extracts unique phone numbers", async () => {
  expect(
    (
      await runTool("text-cleaner", "  “one” \n\n“one”\n  <b>two</b>", {
        quotes: true,
        tags: true,
      })
    ).value,
  ).toBe('"one"\ntwo')
  expect(
    (
      await runTool(
        "extract-phone-numbers",
        "Call +1 (415) 555-0100, or +1 (415) 555-0100.",
      )
    ).value,
  ).toBe("+1 (415) 555-0100")
  expect(
    (await runTool("shuffle-lines", "a\nb\nc\nd", { seed: 42 })).value,
  ).toEqual((await runTool("shuffle-lines", "a\nb\nc\nd", { seed: 42 })).value)
})
test("repeated phrase detection removes redundant subphrases and lorem respects requested counts", async () => {
  const r = await runTool(
    "repeated-phrase-finder",
    "It runs locally. It runs locally. The the.",
  )
  expect(JSON.parse(String(r.metrics?.Rows))).toContainEqual([
    "it runs locally",
    2,
  ])
  expect(JSON.parse(String(r.metrics?.Doubled))).toEqual(["the the"])
  const w = await runTool("lorem-ipsum", "", {
    mode: "Words",
    count: 7,
    seed: 10,
  })
  expect(String(w.value).split(" ").length).toBe(7)
})
