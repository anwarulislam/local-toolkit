import { test, expect } from "bun:test"
import { runTool } from "../src/core"
test("JWT signatures verify with the right key and reject a different key", async () => {
  const key = "local-development-example-only-32-bytes",
    r = await runTool("jwt-generator", '{"sub":"local"}', { key }),
    data = async (secret: string) =>
      JSON.parse(
        String((await runTool("jwt-inspect", r.value, { secret })).value),
      )
  expect((await data("")).verified).toBe("not verified")
  expect((await data(key)).verified).toBe("valid")
  expect((await data("wrong")).verified).toBe("invalid")
})
test("TOTP matches the RFC 6238 SHA-1 vector at second 59", async () => {
  const secret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"
  const r = await runTool("totp-generator", secret, {
    time: 59000,
    digits: "8",
  })
  expect(r.value).toBe("94287082")
  expect(
    (await runTool("totp-generator", String(r.metrics?.uri), { time: 59000 }))
      .value,
  ).toBe("94287082")
})
