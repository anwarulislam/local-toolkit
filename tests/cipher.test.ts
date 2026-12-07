import { test, expect } from "bun:test"
import { runTool } from "../src/core"
const password = "Fixture-only passphrase 438!",
  textFixture =
    "RVZSWQEACSfAaqkpQP0xTWcWIWyIzlj3o/2Hj0xYHgKsdwfPfECkQv+V4whHHdEC5Ul4C9tWqI+PwzdpO+jk/Ih0OzHLdZkMYw==",
  fileFixture =
    "RVZSWQEACSfAvsYTlMqZypGRLA+hMwL0Kdn18lchoitxUyHQUW+tSxtEbUE6/u9WkAvwO6ufDlk9A2fljZx7i/1ny07otFTohu3B7uhAYjl0"
test("encrypted reference fixtures decrypt with authenticated filenames and intact Unicode content", async () => {
  expect((await runTool("decrypt-text", textFixture, { password })).value).toBe(
    "Local Toolkit 🎨",
  )
  const r = await runTool(
    "decrypt-file",
    new Blob([Buffer.from(fileFixture, "base64")]),
    { password },
  )
  expect(r.filename).toBe("demo.txt")
  expect(await (r.value as Blob).text()).toBe("Local Toolkit 🎨")
  await expect(
    runTool("decrypt-text", textFixture, { password: "wrong" }),
  ).rejects.toThrow()
  const changed = Buffer.from(textFixture, "base64")
  changed[31] ^= 1
  await expect(
    runTool("decrypt-text", changed.toString("base64"), { password }),
  ).rejects.toThrow()
})
test("cipher randomizes repeated encryptions and round trips exact bytes", async () => {
  const input = new File([new Uint8Array([0, 13, 254, 255])], "résumé.bin"),
    a = await runTool("encrypt-file", input, { password }),
    b = await runTool("encrypt-file", input, { password })
  expect(await (a.value as Blob).arrayBuffer()).not.toEqual(
    await (b.value as Blob).arrayBuffer(),
  )
  const r = await runTool("decrypt-file", a.value, { password })
  expect(r.filename).toBe(input.name)
  expect(await (r.value as Blob).arrayBuffer()).toEqual(
    await input.arrayBuffer(),
  )
})
