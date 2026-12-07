import { test, expect } from "bun:test"
import { runTool } from "../src/core"
import { codecFormats } from "../src/core/engines/codecs-specs"
const input = "Az ✓😀!"
test("reference byte encodings and reversible Unicode conversion", async () => {
  const outputs = [
    "41 7a 20 e2 9c 93 f0 9f 98 80 21",
    "01000001 01111010 00100000 11100010 10011100 10010011 11110000 10011111 10011000 10000000 00100001",
    "101 172 040 342 234 223 360 237 230 200 041",
    "65 122 32 226 156 147 240 159 152 128 33",
    "U+0041 U+007A U+0020 U+2713 U+1F600 U+0021",
    "Az \\u2713\\u{1F600}!",
    "IF5CBYU4SPYJ7GEAEE======",
    "Nm ✓😀!",
    ".- --.. / -.-.--",
  ]
  for (const [i, format] of codecFormats.entries()) {
    const { value } = await runTool("hex-encoder", input, { format })
    expect(value).toBe(outputs[i])
    expect(
      (await runTool("hex-decoder", String(value), { format })).value,
    ).toBe(format === "Morse code" ? "AZ !" : input)
  }
})
test("HTML stays text, URL encodings differ, and invalid byte input reports an error", async () => {
  expect(
    (await runTool("html-decode", "&lt;b&gt;Caf&eacute;&lt;/b&gt;")).value,
  ).toBe("<b>Café</b>")
  expect((await runTool("html-entities", '<a href="&">')).value).toBe(
    "&lt;a href=&quot;&amp;&quot;&gt;",
  )
  expect(
    (await runTool("url-encoder", "A B&+", { urlMode: "Form (+)" })).value,
  ).toBe("A+B%26%2B")
  expect((await runTool("url-decoder", "A+B%26%2B")).value).toBe("A B&+")
  expect((await runTool("regex-escape", "a[0].*")).value).toBe("a\\[0\\]\\.\\*")
  await expect(runTool("hex-decoder", "GG")).rejects.toThrow("Invalid hex")
})
