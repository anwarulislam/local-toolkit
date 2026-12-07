import { expect, test } from "bun:test"
import { resolveRoute } from "../scripts/preview"
test("resolves clean static routes and assets and leaves unknown paths missing", () => {
  const paths = new Set(["/index.html", "/tools/demo/index.html", "/x.css"])
  expect(resolveRoute("/", paths)).toBe("/index.html")
  expect(resolveRoute("/tools/demo/", paths)).toBe("/tools/demo/index.html")
  expect(resolveRoute("/tools/demo", paths)).toBe("/tools/demo/index.html")
  expect(resolveRoute("/x.css", paths)).toBe("/x.css")
  expect(resolveRoute("/missing", paths)).toBeUndefined()
})
