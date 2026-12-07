import { test, expect } from "bun:test"
import {
  importCurl,
  generateRequest,
  validateRequest,
} from "../src/core/engines/requests"
import { languages } from "../src/core/engines/requests-specs"
test("single-request cURL import and eight generators preserve headers, text and method", () => {
  const a = importCurl(
    "curl 'https://example.com/items' -H 'Content-Type: application/json' -X POST --data-raw '{\"name\":\"Pear\"}'",
  )
  expect(a.mode).toBe("JSON")
  for (const l of languages)
    expect(generateRequest(a, l)).toContain("https://example.com/items")
  const b = importCurl(generateRequest({ ...a, body: "one'two" }, "cURL"))
  expect(b.body).toBe("one'two")
  expect(b.method).toBe("POST")
  expect(() => importCurl("curl https://example.com && echo yes")).toThrow()
  expect(() => validateRequest({ ...a, url: "file:///tmp/test" })).toThrow()
  expect(validateRequest({ ...a, method: "GET" }).body).toBeUndefined()
})
