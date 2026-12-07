import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
import { sourceIds } from "../src/core/engines/source-format-specs"
export async function checkSourceFormat(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    for (const id of sourceIds) {
      await p.goto(new URL("/tools/" + id + "/", url).href)
      const sql = id.startsWith("sql"),
        yaml = id.startsWith("yaml"),
        xml = id.startsWith("xml"),
        html = id.startsWith("html")
      const s = sql
        ? "select 'a  b' from tools;"
        : yaml
          ? "label: sample\nvalue: 4"
          : xml
            ? "<root><child/></root>"
            : html
              ? "<main><p>sample</p></main>"
              : ".sample{color:red}"
      await p.locator(".editor-pane textarea").first().fill(s)
      await p.waitForFunction(
        ([s, valid]) => {
          const v = (
            document.querySelectorAll(
              ".editor-pane textarea",
            )[1] as HTMLTextAreaElement
          )?.value
          return (
            v &&
            (valid
              ? v.includes("Well-formed")
              : v.toLowerCase().includes(String(s)))
          )
        },
        [
          sql ? "a  b" : yaml || !xml ? "sample" : "root",
          id === "xml-validator",
        ],
      )
      if (!sql) {
        const dl = p.waitForEvent("download")
        await p.getByRole("button", { name: "Download", exact: true }).click()
        const d = await dl
        assert.equal(
          await Bun.file((await d.path())!).text(),
          await p.locator(".editor-pane textarea").last().inputValue(),
        )
      }
    }
  } finally {
    await p.close()
  }
}
