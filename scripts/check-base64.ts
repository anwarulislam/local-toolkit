import assert from "node:assert/strict"
import type { Browser } from "playwright-core"
export async function checkBase64(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    const go = (id: string) => p.goto(new URL("/tools/" + id + "/", url).href)
    await go("base64")
    await p.getByLabel("Text", { exact: true }).fill("Local ✓")
    await p.waitForFunction(
      () =>
        (document.querySelector('[aria-label="Base64"]') as HTMLTextAreaElement)
          ?.value === "TG9jYWwg4pyT",
    )
    await p.getByRole("button", { name: "Use output as input" }).click()
    await p.waitForFunction(
      () =>
        (document.querySelector('[aria-label="Text"]') as HTMLTextAreaElement)
          ?.value === "Local ✓",
    )
    await go("base64-decode")
    await p.getByLabel("Base64", { exact: true }).fill("AA==")
    await p.waitForFunction(
      () =>
        (document.querySelector('[aria-label="Text"]') as HTMLTextAreaElement)
          ?.value === "\u0000",
    )
    await go("image-to-base64")
    await p.getByLabel("Open file to encode", { exact: true }).setInputFiles({
      name: "sample.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("Local ✓"),
    })
    await p.getByRole("button", { name: "Data URL", exact: true }).click()
    await p.waitForFunction(
      () =>
        (
          document.querySelector(
            '[aria-label="Base64 output"]',
          ) as HTMLTextAreaElement
        )?.value === "data:text/plain;base64,TG9jYWwg4pyT",
    )
    await p
      .getByLabel("Base64 or data URL", { exact: true })
      .fill("data:text/plain;base64,TG9jYWwg4pyT")
    const dl = p.waitForEvent("download")
    await p.getByRole("button", { name: "Download decoded file" }).click()
    assert.equal(await Bun.file((await (await dl).path())!).text(), "Local ✓")
  } finally {
    await p.close()
  }
}
