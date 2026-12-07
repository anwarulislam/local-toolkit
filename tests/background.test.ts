import { test, expect } from "bun:test"
import { patternCss } from "../src/core/engines/background"
import { describeTool } from "../src/core"
test("pattern exports use the reference line thickness, tile size and palette", () => {
  const o = Object.fromEntries(
    describeTool("css-pattern-generator").fields.map((f) => [f.key, f.initial]),
  )
  expect(patternCss(o)).toBe(
    "background: repeating-linear-gradient(225deg, #FFD84D 0 14px, #4D6FFF 14px 48px);",
  )
  expect(patternCss({ ...o, mode: "Dots" })).toContain(
    "radial-gradient(#FFD84D 7px, transparent 0)",
  )
  expect(patternCss({ ...o, mode: "Waves" })).toBe("")
  expect(() => patternCss({ ...o, colors: "red" })).toThrow()
})
