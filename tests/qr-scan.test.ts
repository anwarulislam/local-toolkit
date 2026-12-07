import { test, expect } from "bun:test"
import { describeCode } from "../src/core/engines/qr-scan"
test("identifies scanned content without following it", () => {
  expect(describeCode("WIFI:T:WPA;S:a\\;b;P:;;")).toBe("Wi-Fi network “a;b”")
  expect(describeCode("javascript:alert(1)")).toBe("Text")
  expect(describeCode("https://example.org")).toBe("Web link")
})
