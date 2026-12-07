import { test, expect } from "bun:test"
import { runTool } from "../src/core"
test("Git helpers preserve semver precedence and build metadata, quote shell input, and deduplicate ignore rules", async () => {
  const v = JSON.parse(
    String(
      (await runTool("semver-parser", "2.0.0-beta.4+sha", { range: "^2.0.0" }))
        .value,
    ),
  )
  expect(v.next.prerelease).toBe("2.0.0-beta.5")
  expect(v.parts.build).toBe("sha")
  expect(v.range).toBe("does not satisfy ^2.0.0")
  expect((await runTool("git-branch-name", "✨ Héllo //$ world")).value).toBe(
    "feature/APP-142-hello-world",
  )
  const c = await runTool("conventional-commit", 'handle "$HOME"', {
    breaking: true,
    issues: "42 ABC-45",
  })
  expect(c.value).toContain("Refs: #42\nRefs: ABC-45")
  expect(c.metrics?.command).toContain("\\$HOME")
  const g = await runTool("gitignore-generator", "*.telemetry")
  expect(g.value).toContain("*.telemetry")
  expect(g.value).toContain(".next/")
  expect(
    JSON.parse(
      String((await runTool("git-commands", "", { section: "Start" })).value),
    ),
  ).toHaveLength(3)
})
