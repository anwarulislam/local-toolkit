import assert from "node:assert/strict"
import type { Browser } from "playwright-core"
export async function checkRegex(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    const go = (id: string) => p.goto(new URL("/tools/" + id + "/", url).href)
    for (const id of ["regex-tester", "regex-library"]) {
      await go(id)
      await p.getByText("Match 2", { exact: true }).waitFor()
      if (id === "regex-library")
        await p.getByRole("button", { name: /ISO date/ }).click()
      await p
        .getByRole("textbox", { name: "Regular expression" })
        .fill("(a)(b)")
      await p.getByLabel("Test string", { exact: true }).fill("ab ab")
      await p.getByRole("checkbox", { name: "Replace", exact: true }).check()
      await p.getByLabel("Replacement", { exact: true }).fill("$2$1")
      await p.waitForFunction(
        () =>
          (
            document.querySelector(
              '[aria-label="Result"]',
            ) as HTMLTextAreaElement
          )?.value === "ba ba",
      )
      assert.equal(await p.locator(".rx-stack mark").count(), 2)
    }
    for (const [id, n] of [
      ["regex-splitter", "Parts (one per line)"],
      ["regex-match-extractor", "Matches (one per line)"],
    ]) {
      await go(id)
      await p
        .getByLabel("Pattern", { exact: true })
        .fill(id.endsWith("splitter") ? "," : "(x)")
      await p
        .getByRole("textbox", { name: "Text", exact: true })
        .fill(id.endsWith("splitter") ? "x,x" : "x x")
      await p.waitForFunction(
        (n) =>
          (
            document.querySelector(
              '[aria-label="' + n + '"]',
            ) as HTMLTextAreaElement
          )?.value === "x\nx",
        n,
      )
    }
    const v = await p.evaluate(async () => {
      const path = "/sdk/index.js",
        sdk = await import(path)
      return (await sdk.runTool("regex-splitter", "a,b")).value
    })
    assert.equal(v, "a\nb")
  } finally {
    await p.close()
  }
}
