import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
export async function checkPrivacy(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    const go = (id: string) => p.goto(new URL("/tools/" + id + "/", url).href)
    await go("hash-generator")
    await p.getByRole("button", { name: "Copy SHA-256", exact: true }).waitFor()
    await p.getByLabel("Input text", { exact: true }).fill("abc")
    await p
      .getByText(
        "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
        { exact: true },
      )
      .waitFor()
    await p.getByRole("button", { name: "Files", exact: true }).click()
    await p.getByLabel("Open files to hash", { exact: true }).setInputFiles([
      { name: "a.txt", mimeType: "text/plain", buffer: Buffer.from("abc") },
      { name: "b.txt", mimeType: "text/plain", buffer: Buffer.from("b") },
    ])
    const dl = p.waitForEvent("download")
    await p.getByRole("button", { name: "Export SHA256SUMS" }).click()
    const sums = await Bun.file((await (await dl).path())!).text()
    assert.match(sums, /15ad  a.txt\n/)
    await go("text-redactor")
    await p.getByRole("button", { name: "[EMAIL]", exact: true }).click()
    await p.waitForFunction(() =>
      (
        document.querySelector('[aria-label="Redacted"]') as HTMLTextAreaElement
      )?.value.includes("[CARD]"),
    )
    await go("passphrase-generator")
    await p.getByLabel("Words", { exact: true }).fill("3")
    await p.waitForFunction(
      () =>
        document.querySelector(".bench-stage strong")?.textContent?.split("-")
          .length === 3,
    )
    await p.getByRole("tab", { name: "Secret key", exact: true }).click()
    await p.getByText("BASE64URL", { exact: true }).waitFor()
    await go("password-generator")
    const tab = (name: string) => p.getByRole("tab", { name, exact: true })
    const button = (name: string) =>
      p.getByRole("button", { name, exact: true })
    await tab("Password").waitFor()
    await p.getByLabel("Length", { exact: true }).fill("24")
    await p.waitForFunction(
      () => document.querySelector("main strong")?.textContent?.length === 24,
    )
    await button("More").click()
    await button("Copy value 2").waitFor()
    await tab("Cat Password").click()
    await p.getByLabel("Password length").press("End")
    await button("Symbols").click()
    await button("Generate").click()
    const generated = p.locator("main output")
    await p.waitForFunction(
      () => document.querySelector("main output")?.textContent?.length === 48,
    )
    const value = await generated.innerText()
    assert.match(value, /^[a-zA-Z0-9]{48}$/)
    assert.match(value, /[A-Z]/)
    assert.match(value, /[a-z]/)
    assert.match(value, /[0-9]/)
    await button("Hide password").click()
    assert.equal(await generated.innerText(), "•".repeat(48))
    assert.ok(
      await p.evaluate(
        (v) =>
          ![sessionStorage, localStorage].some((storage) =>
            JSON.stringify(storage).includes(v),
          ),
        value,
      ),
    )
    await p.reload()
    await p.getByText("Pspsps", { exact: true }).waitFor()
    assert.equal(
      await tab("Cat Password").getAttribute("aria-selected"),
      "true",
    )
    await tab("PIN").click()
    await p.reload()
    await p.getByLabel("Length", { exact: true }).waitFor()
    assert.equal(await tab("PIN").getAttribute("aria-selected"), "true")
    await p.waitForFunction(() =>
      /^\d{6}$/.test(document.querySelector("main strong")?.textContent || ""),
    )
  } finally {
    await p.close()
  }
}
