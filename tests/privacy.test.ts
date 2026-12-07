import { test, expect } from "bun:test"
import { runTool, describeTool } from "../src/core"
test("hash and HMAC handle UTF-8 and raw bytes", async () => {
  const hash = JSON.parse(
    String((await runTool("hash-generator", "abc")).value),
  )[0]
  expect(hash.hashes["SHA-256"]).toBe(
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  )
  const r = await runTool(
    "hash-generator",
    "The quick brown fox jumps over the lazy dog",
    { hmac: true, secret: "key" },
  )
  expect(JSON.parse(String(r.value))[0].hashes["SHA-256"]).toBe(
    "f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8",
  )
  expect(
    (await runTool("hash-generator", [new File(["abc"], "a.txt")])).metrics
      ?.sums,
  ).toBe(hash.sha + "  a.txt")
})
test("redactor masks literal names and checksum-valid credit cards without replacing unselected URLs", async () => {
  const r = await runTool(
    "text-redactor",
    describeTool("text-redactor").example,
    { style: "[EMAIL]" },
  )
  for (const k of ["CUSTOM", "EMAIL", "PHONE", "CARD", "IBAN", "IP"])
    expect(r.value).toContain("[" + k + "]")
  expect(r.value).toContain("https://support.example.com")
  expect(
    (
      await runTool("text-redactor", "a.[x] c", {
        words: "a.[x]",
        style: "[EMAIL]",
      })
    ).value,
  ).toBe("[CUSTOM] c")
})
test("passphrase word count, separator, entropy and alternate formats", async () => {
  const r = await runTool("passphrase-generator", "", {
    count: 2,
    words: 4,
    digit: false,
    separator: " ",
  })
  expect(String(r.value).split("\n")).toHaveLength(2)
  expect(String(r.value).split("\n")[0].split(" ")).toHaveLength(4)
  expect(r.metrics?.bits).toBe(44)
  for (const mode of ["Secret key", "Random string", "Password"])
    expect(
      (await runTool("passphrase-generator", "", { mode, count: 1 })).value,
    ).toBeTruthy()
})
