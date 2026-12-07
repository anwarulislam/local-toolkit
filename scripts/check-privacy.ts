import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
export async function checkPrivacy(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    const go = (id: string) => p.goto(new URL("/tools/" + id + "/", url).href)
    await go("hash-generator")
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
    await p.getByRole("button", { name: "Secret key", exact: true }).click()
    await p.getByText("BASE64URL", { exact: true }).waitFor()
  } finally {
    await p.close()
  }
}
