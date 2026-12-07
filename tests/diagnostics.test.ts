import { test, expect } from "bun:test"
import { runTool } from "../src/core"
test("diagnostics parse supplied user agents and keyboard events without a window", async () => {
  const run = async (id: string, s: string) =>
    JSON.parse(String((await runTool(id, s)).value))
  const v = await run(
    "user-agent",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1",
  )
  expect(v.Browser).toBe("Safari 16.0")
  expect(v["Device type"]).toBe("Mobile")
  expect(
    await run(
      "keyboard-tester",
      JSON.stringify({
        key: "Enter",
        code: "NumpadEnter",
        location: 3,
        shiftKey: true,
      }),
    ),
  ).toMatchObject({ location: "Numpad", modifiers: "Shift" })
  await expect(run("keyboard-tester", "{}")).rejects.toThrow("event.key")
})
