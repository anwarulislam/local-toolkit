import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
export async function checkPostCount(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    await p.goto(new URL("/tools/social-character-counter/", url).href)
    await p
      .getByRole("textbox", { name: "Your post" })
      .fill("A👩‍💻 漢字 https://example.com/a 🪁")
    await p.getByText("31 characters · 4 words").waitFor()
    assert.match(
      await p
        .getByRole("region", { name: "X / Twitter post", exact: true })
        .innerText(),
      /35 \/ 280/,
    )
    await p.getByRole("textbox", { name: "Your post" }).fill("a".repeat(161))
    await p
      .getByRole("region", { name: "SMS (one segment)", exact: true })
      .getByText("1 over the limit")
      .waitFor()
  } finally {
    await p.close()
  }
}
