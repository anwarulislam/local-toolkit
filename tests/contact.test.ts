import { test, expect } from "bun:test"
import { contactEmail, contactTopics, emailLink } from "../src/core/contact"
test("contact topics compose distinct drafts addressed to the maintainer", () => {
  const subjects = contactTopics.map((t) => new URL(emailLink(t.subject)))
  expect(
    new Set(subjects.map((url) => url.searchParams.get("subject"))).size,
  ).toBe(3)
  expect(
    subjects.every(
      (url) => url.protocol === "mailto:" && url.pathname === contactEmail,
    ),
  ).toBe(true)
})
