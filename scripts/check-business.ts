import assert from "node:assert/strict"
import type { Browser } from "playwright-core"
import { PDFDocument } from "pdf-lib"
export async function checkBusiness(browser: Browser, url: URL) {
  const ctx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    }),
    p = await ctx.newPage(),
    external: string[] = []
  await ctx.route(/^https?:/, (r) => {
    if (new URL(r.request().url()).origin === url.origin) return r.continue()
    external.push(r.request().url())
    return r.abort()
  })
  try {
    await p.goto(new URL("/tools/invoice-hours/", url).href)
    await p.getByLabel("Item 1 Hours").fill("10.5")
    await p.getByLabel("Item 1 description").fill("Consulting – review")
    await p.getByRole("button", { name: "Add item" }).click()
    await p.getByLabel("Item 3 price").fill("30")
    await p.getByLabel("Item 3 description").fill("Delivery")
    await p
      .frameLocator('iframe[title="Invoice preview"]')
      .getByText("Consulting – review")
      .waitFor()
    await p.reload()
    assert.equal(await p.getByLabel("Item 1 Hours").inputValue(), "10.5")
    await p.getByRole("button", { name: "Remove item 2" }).click()
    await p.getByLabel("Currency", { exact: true }).click()
    await p.getByRole("option", { name: "EUR" }).click()
    await p
      .getByRole("spinbutton", { name: "Tax rate %", exact: true })
      .fill("10")
    await p.getByLabel("A4", { exact: true }).click()
    const dl = p.waitForEvent("download")
    await p.getByRole("button", { name: "PDF", exact: true }).click()
    const result = await dl
    assert.match(result.suggestedFilename(), /^INV-\d{4}-001\.pdf$/)
    const pdf = await PDFDocument.load(
      await Bun.file((await result.path())!).bytes(),
    )
    assert.ok(Math.abs(pdf.getPage(0).getWidth() - 595.28) < 0.1)
    await p.getByRole("button", { name: "New", exact: true }).click()
    await p.getByRole("button", { name: "Cancel", exact: true }).click()
    assert.equal(await p.getByLabel("Item 1 Hours").inputValue(), "10.5")
    await p.getByRole("button", { name: "New", exact: true }).click()
    await p.getByRole("button", { name: "New document", exact: true }).click()
    assert.equal(await p.getByLabel("Item 1 Hours").inputValue(), "12.5")
    await p.goto(new URL("/tools/packing-slip/", url).href)
    await p.getByLabel("Item 1 Qty").waitFor()
    assert.equal(await p.getByLabel("Item 1 price").count(), 0)
    await p
      .frameLocator('iframe[title="Packing slip preview"]')
      .getByText("Ship to", { exact: true })
      .waitFor()
    assert.deepEqual(external, [])
  } finally {
    await ctx.close()
  }
}
