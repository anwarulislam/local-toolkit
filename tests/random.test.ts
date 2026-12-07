import { test, expect } from "bun:test"
import { runTool } from "../src/core"
import { passwordEntropy } from "../src/core/engines/random"
test("uniform passwords obey every requested character class and entropy policy", async () => {
  const r = await runTool("password-generator", "", { length: 6, count: 50 })
  for (const s of String(r.value).split("\n")) {
    expect(s.length).toBe(6)
    expect(s).toMatch(/[a-z]/)
    expect(s).toMatch(/[A-Z]/)
    expect(s).toMatch(/[0-9]/)
    expect(s).toMatch(/[^A-Za-z0-9]/)
    expect(s).not.toMatch(/[Il1O0]/)
  }
  expect(passwordEntropy(["ab", "cd"], 2)).toBe(3)
  expect(Number.isFinite(passwordEntropy(["a".repeat(90)], 128))).toBe(true)
  await expect(
    runTool("password-generator", "", {
      lower: false,
      upper: false,
      symbols: false,
      digits: false,
    }),
  ).rejects.toThrow("at least one")
})
test("key encodings, identifiers, alphabets and PINs have the requested structure", async () => {
  const run = async (id: string, opts = {}) =>
    String((await runTool(id, "", opts)).value)
  expect(await run("pin-generator")).toMatch(/^\d{6}$/)
  expect(await run("random-hex")).toMatch(/^[a-f\d]{32}$/)
  expect(
    await run("nanoid-generator", { alphabet: "aab", length: 12 }),
  ).toMatch(/^[ab]{12}$/)
  expect(await run("random-string", { alphabet: "xy" })).toMatch(/^[xy]{32}$/)
  await expect(run("random-string", { alphabet: "💡" })).rejects.toThrow(
    "ASCII",
  )
  expect((await run("uuid-generator", { version: "v7" })).slice(14, 15)).toBe(
    "7",
  )
  expect(await run("uuid-generator", { upper: true, braces: true })).toMatch(
    /^\{[A-F\d]{8}-[A-F\d]{4}-4[A-F\d]{3}-[89AB][A-F\d]{3}-[A-F\d]{12}\}$/,
  )
  expect(atob(await run("random-base64")).length).toBe(32)
  expect(
    await run("secret-generator", { encoding: "Base64URL", bits: "128" }),
  ).toMatch(/^[\w-]{22}$/)
})
