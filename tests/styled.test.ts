import { test, expect } from "bun:test"
import { runTool } from "../src/core"
import { styleNames, stylePresets } from "../src/core/engines/styled-specs"
import { styleText, plainText } from "../src/core/engines/styled"
test("all style presets use the same Unicode transformation as the API", async () => {
  for (const [id, style] of Object.entries(stylePresets)) {
    const result = await runTool(id, "Text")
    expect(result.value).toBe(
      id === "fancy-to-plain-text" ? "Text" : styleText("Text", style),
    )
  }
  for (const style of styleNames)
    expect(styleText("Hello 123😄", style)).toContain("😄")
  expect(styleText("Hello!", "Circled")).toBe("Ⓗⓔⓛⓛⓞ!")
  expect(styleText("Az 1!", "Fullwidth (vaporwave)")).toBe("Ａｚ　１！")
  expect(styleText("Ab cd?", "Strikethrough")).toBe("A̶b̶ c̶d̶?̶")
  expect(plainText("𝓣𝓮𝔁𝓽 Ⓗⓔⓛⓛⓞ ＡＢＣ ᴘʟᴀɪɴ café")).toBe(
    "Text Hello ABC plain café",
  )
})
