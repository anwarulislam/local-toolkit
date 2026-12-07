import { test, expect } from "bun:test"
import { runTool } from "../src/core"
test("text, URL-safe Base64 and binary data URLs round trip", async () => {
  expect((await runTool("base64", "Local ✓")).value).toBe("TG9jYWwg4pyT")
  expect((await runTool("base64-decode", "TG9jYWwg4pyT")).value).toBe("Local ✓")
  expect(
    (
      await runTool("base64", new Blob([Uint8Array.from([251, 255])]), {
        format: "Base64URL",
      })
    ).value,
  ).toBe("-_8")
  const v = await runTool("image-to-base64", "data:image/png;base64,+/8=", {
    direction: "Decode",
  })
  expect(v.filename).toBe("decoded.png")
  expect([...new Uint8Array(await (v.value as Blob).arrayBuffer())]).toEqual([
    251, 255,
  ])
  await expect(runTool("base64-decode", "a!")).rejects.toThrow()
  await expect(runTool("base64-decode", "//8=")).rejects.toThrow("UTF-8")
})
