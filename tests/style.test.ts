import { test, expect } from "bun:test"
import { runTool } from "../src/core"
import { blobRadius } from "../src/core/engines/style"
test("CSS generators reproduce reference defaults and edited states", async () => {
  expect(blobRadius(42, 60)).toBe("36% 64% 27% 73% / 54% 34% 66% 46%")
  expect(blobRadius(3, 100)).toBe("29% 71% 54% 46% / 80% 72% 28% 20%")
  expect(
    (await runTool("text-shadow-generator", "", { layers: 2 })).value,
  ).toContain("3px 3px 0px rgba(17, 17, 17, 1), 6px 6px")
  expect(
    (await runTool("neumorphism-generator", "", { shape: "Pressed" })).value,
  ).toContain("inset 14px 14px 28px #a8abb1, inset -14px -14px 28px #eceff4")
  expect(
    (await runTool("css-button-generator", "", { style: "Outline" })).value,
  ).toContain("border: 2px solid #4D6FFF")
  expect(
    (await runTool("css-noise-generator", "", { detail: 5 })).value,
  ).toContain("numOctaves='5'")
  await expect(
    runTool("glassmorphism-generator", "", { tintColor: "nope" }),
  ).rejects.toThrow("hex color")
})
