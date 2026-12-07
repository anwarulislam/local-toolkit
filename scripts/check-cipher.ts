import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
export async function checkCipher(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    const go = (id: string) => p.goto(new URL("/tools/" + id + "/", url).href),
      pass = "Local test only 438!",
      setPass = async (enc: boolean) => {
        await p.getByLabel("Password", { exact: true }).fill(pass)
        if (enc)
          await p.getByLabel("Confirm password", { exact: true }).fill(pass)
      },
      act = (op: string) =>
        p
          .locator(".bench-commands")
          .getByRole("button", { name: op, exact: true })
          .click()
    await go("encrypt-text")
    await p.getByLabel("Text to encrypt").fill("Local 🎨")
    await setPass(true)
    await act("Encrypt")
    await p.locator("pre").filter({ hasText: /RVZSW/ }).waitFor()
    const encrypted = await p.locator(".bench-stage pre").innerText()
    await go("decrypt-text")
    await p.getByLabel("Encrypted text (Base64)").fill(encrypted)
    await setPass(false)
    await act("Decrypt")
    await p.locator("pre").filter({ hasText: "Local 🎨" }).waitFor()
    await go("encrypt-file")
    await p.getByLabel("Open file", { exact: true }).setInputFiles({
      name: "a.bin",
      mimeType: "application/octet-stream",
      buffer: Buffer.from([0, 13, 254]),
    })
    await setPass(true)
    const event = p.waitForEvent("download")
    await act("Encrypt")
    const d = await event
    assert.equal(d.suggestedFilename(), "a.bin.enc")
    const bytes = Buffer.from(await Bun.file((await d.path())!).arrayBuffer())
    await go("decrypt-file")
    await p.getByLabel("Open file", { exact: true }).setInputFiles({
      name: "a.bin.enc",
      mimeType: "application/octet-stream",
      buffer: bytes,
    })
    await setPass(false)
    const decrypted = p.waitForEvent("download")
    await act("Decrypt")
    const file = await decrypted
    assert.equal(file.suggestedFilename(), "a.bin")
    assert.deepEqual(
      [...new Uint8Array(await Bun.file((await file.path())!).arrayBuffer())],
      [0, 13, 254],
    )
  } finally {
    await p.close()
  }
}
