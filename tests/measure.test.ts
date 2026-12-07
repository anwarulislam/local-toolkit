import { expect, test } from "bun:test"
import { runTool } from "../src/core"
test("fluid text hits both viewport endpoints, type and spacing tokens match reference values", async () => {
  expect((await runTool("clamp-generator")).value).toBe(
    "clamp(1.125rem, 0.7826rem + 1.5217vw, 2rem)",
  )
  expect((await runTool("type-scale", "", { fluid: true })).value).toContain(
    "--text-lg: clamp(1.063rem, 0.989rem + 0.326vw, 1.25rem)",
  )
  expect(
    (await runTool("spacing-calculator", "", { scale: "Geometric" })).value,
  ).toContain("--space-5: 2.5625rem; /* 41px */")
  expect(
    (await runTool("resolution-calculator")).metrics?.["Pixel density"],
  ).toBe("133.5 PPI")
  expect((await runTool("aspect-ratio", "", { rw: 4, rh: 3 })).value).toBe(
    "aspect-ratio: 4 / 3;",
  )
  expect((await runTool("viewport-calculator")).metrics?.Pixels).toBe("72px")
})
