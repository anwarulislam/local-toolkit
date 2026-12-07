import assert from "node:assert/strict"
import type { Browser } from "playwright-core"
export async function checkClean(browser: Browser, url: URL) {
  const p = await browser.newPage()
  const go = (id: string) => p.goto(new URL("/tools/" + id + "/", url).href)
  try {
    for (const [id, s, out] of [
      ["text-cleaner", "  one  \n\none\n two ", "one\ntwo"],
      ["strip-html-tags", "A <b>tool</b>", "A tool"],
      ["smart-quotes", "“Tool”", '"Tool"'],
      [
        "extract-phone-numbers",
        "Call +1 (415) 555-0100 twice.",
        "+1 (415) 555-0100",
      ],
      ["shuffle-lines", "single", "single"],
    ]) {
      await go(id)
      await p.getByLabel("Input text", { exact: true }).fill(s)
      await p.waitForFunction(
        (out) =>
          (
            document.querySelectorAll(
              ".editor-pane textarea",
            )[1] as HTMLTextAreaElement
          )?.value === out,
        out,
      )
      await p.getByRole("button", { name: "Apply", exact: true }).click()
      assert.equal(
        await p.getByLabel("Input text", { exact: true }).inputValue(),
        out,
      )
    }
    await go("repeated-phrase-finder")
    await p
      .getByLabel("Text", { exact: true })
      .fill("One tool works. One tool works.")
    await p.getByRole("cell", { name: "one tool works", exact: true }).waitFor()
    await go("lorem-ipsum")
    await p.getByRole("button", { name: "Words", exact: true }).click()
    await p.getByLabel("How many", { exact: true }).fill("4")
    await p.getByText("Lorem ipsum dolor sit", { exact: true }).waitFor()
  } finally {
    await p.close()
  }
}
