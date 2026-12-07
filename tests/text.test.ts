import { test, expect } from "bun:test"
import { runTool } from "../src/core"
import { caseIds } from "../src/core/engines/text-specs"
const run = async (id: string, text: string, o = {}) =>
  (await runTool(id, text, o)).value
test("case presets and explicit style share an engine", async () => {
  const want = [
    "helloWorld",
    "HelloWorld",
    "hello_world",
    "hello-world",
    "HELLO_WORLD",
    "hello.world",
    "hello/world",
    "hello world",
    "HELLO WORLD",
    "Hello World",
    "Hello world",
  ]
  for (const [i, id] of caseIds.entries()) {
    expect(await run(id, "Hello World")).toBe(want[i])
    expect(await run("case-converter", "Hello World", { style: id })).toBe(
      want[i],
    )
  }
})
test("counts graphemes, bytes, paragraphs and words independently", async () => {
  expect(await run("character-counter", "👨‍👩‍👧‍👦")).toBe("1")
  const r = await runTool("word-counter", "One two three.")
  expect(r.metrics).toMatchObject({ Words: 3, "UTF-8 bytes": 14 })
  expect(await run("reading-time", "one ".repeat(200))).toBe("60")
  expect(await run("paragraph-counter", "one\r\n\r\ntwo")).toBe("2")
})
test("line transforms and extraction use actual source boundaries", async () => {
  const rows = [
    ["remove-duplicate-lines", "A\r\nB\r\nA", "A\r\nB"],
    ["reverse-lines", "A\nB", "B\nA"],
    ["remove-empty-lines", "A\n \nB", "A\nB"],
    ["trim-whitespace", " A \n B ", "A\nB"],
    ["slug-generator", "Crème brûlée", "creme-brulee"],
    ["extract-hashtags", "one #ঢাকা", "#ঢাকা"],
    ["extract-emails", "a+b@site.org.", "a+b@site.org"],
    ["extract-mentions", "a@site.org @person", "@person"],
    ["extract-urls", "see https://example.org.", "https://example.org"],
    ["duplicate-word-finder", "Hi hi, hello", "hi\t2"],
  ]
  for (const [id, s, want] of rows) expect(await run(id, s)).toBe(want)
  expect(await run("sort-lines", "a10\na2", { order: "Natural" })).toBe(
    "a2\na10",
  )
  expect(
    await run("find-replace", "a$a", { find: "a", replacement: "$1" }),
  ).toBe("$1$$1")
})
