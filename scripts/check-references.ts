import type { Browser } from "playwright-core"
export async function checkReferences(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    const go = (id: string) => p.goto(new URL("/tools/" + id + "/", url).href)
    for (const [id, label, q, v] of [
      ["ascii-table", "Search ASCII table", "tab", "HT"],
      ["http-status", "Search status codes", "429", "Too Many Requests"],
      ["http-headers-reference", "Search headers", "etag", "ETag"],
    ]) {
      await go(id)
      await p.getByLabel(label, { exact: true }).fill(q)
      await p.getByText(v, { exact: true }).first().waitFor()
    }
    await go("unicode-inspector")
    await p.getByLabel("Input", { exact: true }).fill("A🎨é")
    await p.getByRole("cell", { name: "D83C DFA8" }).waitFor()
    await go("mime-lookup")
    await p.getByLabel("Inspect local file").setInputFiles({
      name: "unknown.bin",
      mimeType: "application/octet-stream",
      buffer: Buffer.from('{"sample":1}'),
    })
    await p
      .locator(".bench-stage [data-slot=badge]")
      .filter({ hasText: "application/json" })
      .waitFor()
    await p
      .getByLabel("Search by extension or MIME type", { exact: true })
      .fill("image/png")
    await p.getByRole("cell", { name: ".png", exact: true }).waitFor()
  } finally {
    await p.close()
  }
}
