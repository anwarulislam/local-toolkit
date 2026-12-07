import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
export async function checkJsonStudio(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    for (const id of ["json-studio", "json-viewer", "json-schema"]) {
      await p.goto(new URL("/tools/" + id + "/", url).href)
      await p.getByLabel("Open JSON file", { exact: true }).setInputFiles({
        name: "sample.json",
        mimeType: "application/json",
        buffer: Buffer.from('[{"name":"A","qty":2},{"name":"B","qty":3}]'),
      })
      if (id === "json-viewer")
        await p
          .locator(".json-document-tree")
          .getByText(/qty/)
          .first()
          .waitFor()
      if (id === "json-schema")
        await p.waitForFunction(() =>
          (
            document.querySelector(
              '[aria-label="Schema output"]',
            ) as HTMLTextAreaElement
          )?.value.includes("2020-12"),
        )
      await p.getByRole("button", { name: "Table", exact: true }).click()
      await p.getByRole("cell", { name: "B", exact: true }).waitFor()
      await p.getByRole("button", { name: "CSV", exact: true }).click()
      await p.waitForFunction(() =>
        (
          document.querySelector(
            '[aria-label="CSV output"]',
          ) as HTMLTextAreaElement
        )?.value.includes("A,2"),
      )
      const dl = p.waitForEvent("download")
      await p
        .locator(".bench-commands")
        .getByRole("button", { name: "Export", exact: true })
        .click()
      assert.equal((await dl).suggestedFilename(), "document.csv")
    }
  } finally {
    await p.close()
  }
}
