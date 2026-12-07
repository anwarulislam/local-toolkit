import { expect, test } from "bun:test"
import { postCount } from "../src/core/engines/post-count"
test("reference platform counts distinguish graphemes, code points, links and SMS allowance", () => {
  const r = postCount("A👩‍💻 漢字 https://example.com/a 🪁")
  expect(r.characters).toBe(31)
  expect(r.words).toBe(4)
  expect(r.graphemes).toBe(29)
  expect(r.rows[0].used).toBe(35)
  expect(r.rows.at(-1)?.used).toBe(71)
  expect(r.rows).toHaveLength(16)
  expect(postCount("").status).toBe("Fits every platform listed")
  expect(postCount("a".repeat(300)).status).toStartWith("Too long for")
})
