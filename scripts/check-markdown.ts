import assert from "node:assert/strict"
import type { Browser } from "playwright-core"
import { mdIds } from "../src/core/engines/markdown-specs"
export async function checkMarkdown(browser: Browser, url: URL) {
  const p = await browser.newPage(),
    remote: string[] = []
  await p.route("https://example.org/**", (r) => {
    remote.push(r.request().url())
    return r.abort()
  })
  const md =
    "# One\n\n## Two\n\n[Link](https://example.org/a)\n\n![pic](https://example.org/p.png)"
  try {
    for (const id of mdIds) {
      await p.goto(new URL("/tools/" + id + "/", url).href)
      if (["markdown-editor", "markdown-preview"].includes(id)) {
        if (id === "markdown-editor")
          await p.getByLabel("Markdown source").fill(md)
        await p
          .frameLocator('iframe[title="Markdown preview"]')
          .getByRole("heading", { name: "One" })
          .waitFor()
        assert.equal(remote.length, 0)
        const dl = p.waitForEvent("download")
        await p.getByRole("button", { name: "HTML", exact: true }).click()
        const d = await dl
        assert.match(
          await Bun.file((await d.path())!).text(),
          /Content-Security-Policy/,
        )
        continue
      }
      await p
        .locator(".editor-pane textarea")
        .first()
        .fill(id === "html-to-markdown" ? "<h1>One</h1><p>Sample.</p>" : md)
      if (id === "markdown-link-extractor")
        await p
          .getByRole("cell", { name: "https://example.org/a", exact: true })
          .waitFor()
      else
        await p.waitForFunction(() =>
          /One/.test(
            (
              document.querySelectorAll(
                ".editor-pane textarea",
              )[1] as HTMLTextAreaElement
            )?.value || "",
          ),
        )
      const dl = p.waitForEvent("download")
      await p.getByRole("button", { name: "Download", exact: true }).click()
      const d = await dl
      assert.ok((await Bun.file((await d.path())!).text()).length > 5)
    }
  } finally {
    await p.close()
  }
}
