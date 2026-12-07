import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
export async function checkCodecs(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    await p.goto(new URL("/tools/hex-encoder/", url).href)
    const input = p.getByRole("textbox", { name: "Text", exact: true })
    await input.fill("Az ✓😀!")
    const matches = (value: string) =>
      p.waitForFunction(
        (v) =>
          (document.querySelector("textarea[readonly]") as HTMLTextAreaElement)
            ?.value === v,
        value,
      )
    await matches("41 7a 20 e2 9c 93 f0 9f 98 80 21")
    await p.getByRole("checkbox", { name: "Uppercase" }).check()
    await matches("41 7A 20 E2 9C 93 F0 9F 98 80 21")
    await p.getByRole("combobox", { name: "Format" }).click()
    await p.getByRole("option", { name: "Base32", exact: true }).click()
    await matches("IF5CBYU4SPYJ7GEAEE======")
    await p.getByRole("button", { name: "Base32 → Text" }).click()
    await p
      .getByRole("textbox", { name: "Base32", exact: true })
      .fill("IF5CBYU4SPYJ7GEAEE======")
    await matches("Az ✓😀!")
    await p.getByLabel("Open a local file").setInputFiles({
      name: "input.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("MZXW6==="),
    })
    await matches("foo")
    await p.getByRole("button", { name: "Clear", exact: true }).click()
    await matches("")
    assert.equal(await p.locator("textarea").count(), 2)
  } finally {
    await p.close()
  }
}
export async function checkTextStyles(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    await p.goto(new URL("/tools/cursive-text-generator/", url).href)
    await p.getByRole("textbox", { name: "Your text" }).fill("Hello!")
    const cards = p.locator("main [data-slot=card]")
    await cards
      .first()
      .locator("[data-slot=card-title]")
      .filter({ hasText: /^ℋℯ𝓁𝓁ℴ!$/ })
      .waitFor()
    assert.equal(await cards.count(), 28)
    assert.equal(
      await cards.first().locator("[data-slot=card-title]").innerText(),
      "ℋℯ𝓁𝓁ℴ!",
    )
    await p.getByRole("button", { name: "Back to plain text" }).click()
    await p
      .getByRole("textbox", { name: "Fancy text to clean up" })
      .fill("𝓣𝓮𝔁𝓽")
    await cards
      .first()
      .locator("[data-slot=card-title]")
      .filter({ hasText: /^Text$/ })
      .waitFor()
    assert.equal(
      await cards.first().locator("[data-slot=card-title]").innerText(),
      "Text",
    )
  } finally {
    await p.close()
  }
}
