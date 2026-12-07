import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
export async function checkToken(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    const go = (id: string) => p.goto(new URL("/tools/" + id + "/", url).href)
    await go("jwt-generator")
    await p.getByLabel("Payload", { exact: true }).fill('{"sub":"sample-user"}')
    await p
      .getByLabel("Secret", { exact: true })
      .fill("this-is-a-local-only-32-byte-example-secret")
    await p.waitForFunction(() => {
      const s = document.querySelector(".bench-stage pre")?.textContent || ""
      return (
        s.split(".").length === 3 &&
        atob(s.split(".")[1]).includes("sample-user")
      )
    })
    const token = await p.locator(".bench-stage pre").innerText()
    for (const id of ["jwt-decoder", "jwt-inspect"]) {
      await go(id)
      await p.getByLabel("JWT", { exact: true }).fill(token)
      await p
        .getByLabel(/Verify with shared secret/)
        .fill("this-is-a-local-only-32-byte-example-secret")
      await p.getByText("Signature valid", { exact: true }).waitFor()
      await p.getByLabel(/Verify with shared secret/).fill("wrong")
      await p.getByText("Signature invalid", { exact: true }).waitFor()
    }
    await go("totp-generator")
    await p.getByRole("button", { name: "New secret" }).click()
    await p.getByRole("img", { name: "Authenticator setup QR code" }).waitFor()
    assert.match(
      await p
        .getByLabel("Secret (Base32) or otpauth:// URI", { exact: true })
        .inputValue(),
      /^[A-Z2-7]{32}$/,
    )
    await p.getByRole("button", { name: "8", exact: true }).click()
    await p.waitForFunction(
      () =>
        document
          .querySelector(".bench-stage strong.font-mono")
          ?.textContent?.replace(/\s/g, "").length === 8,
    )
  } finally {
    await p.close()
  }
}
