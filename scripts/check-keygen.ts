import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
export async function checkKeygen(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    for (const id of [
      "key-pair-generator",
      "rsa-key-generator",
      "ssh-key-generator",
    ]) {
      await p.goto(new URL("/tools/" + id + "/", url).href)
      await p.getByLabel("Comment", { exact: true }).fill("local-test")
      await p
        .getByRole("button", { name: "Generate key pair", exact: true })
        .click()
      await p.getByRole("button", { name: "OpenSSH", exact: true }).waitFor()
      await p.getByRole("button", { name: "OpenSSH", exact: true }).click()
      const pub = await p
        .getByRole("textbox", { name: /Public key \(authorized/ })
        .inputValue()
      assert.match(pub, / local-test$/)
      await p.getByRole("button", { name: "PEM", exact: true }).click()
      assert.match(
        await p
          .getByLabel("Private key (PKCS#8)", { exact: true })
          .inputValue(),
        /BEGIN PRIVATE KEY/,
      )
      await p.getByRole("button", { name: "JWK", exact: true }).click()
      const jwk = JSON.parse(
        await p.getByLabel("Public JWK", { exact: true }).inputValue(),
      )
      assert.equal(jwk.kty, id === "rsa-key-generator" ? "RSA" : "OKP")
    }
  } finally {
    await p.close()
  }
}
