import { test, expect } from "bun:test"
import { runTool } from "../src/core"
test("playground packages escaped source in a restricted document without evaluating it", async () => {
  const doc = String(
    (
      await runTool("html-playground", "<h1>Hi</h1>", {
        js: 'console.log("</script>")',
      })
    ).value,
  )
  expect(doc).toContain("connect-src 'none'")
  expect(doc.match(/<\/script>/g)).toHaveLength(1)
  expect(doc).toContain("\\u003ch1>Hi")
  expect(doc).toContain('"standalone"')
})
