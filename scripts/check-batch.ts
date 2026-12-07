import type { Page } from "playwright-core"
import assert from "node:assert/strict"
import { unzipSync, strFromU8 } from "fflate"
import type { BatchItem } from "../src/core"

export async function checkBatch(page: Page, base: URL, png: string) {
  const image = {
    name: "pair.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  }
  await page.setViewportSize({ width: 1280, height: 880 })
  await page.goto(new URL("/tools/batch-resize/", base).href)
  await page
    .getByLabel("Choose batch images")
    .setInputFiles([
      image,
      image,
      { ...image, name: "bad.png", buffer: Buffer.from("broken") },
    ])
  const side = page.getByRole("complementary", { name: "Batch Resize options" })
  await side.getByRole("button", { name: "Percent", exact: true }).click()
  await side.getByLabel("Scale (%)", { exact: true }).fill("50")
  await page
    .getByRole("button", { name: "Settings for pair.png" })
    .nth(1)
    .click()
  await side.getByLabel("Scale (%)", { exact: true }).fill("25")
  await page.getByRole("button", { name: "Process 3 images" }).click()
  const download = page.waitForEvent("download")
  await page.getByRole("button", { name: "Download ZIP" }).click()
  const dl = await download
  assert.equal(dl.suggestedFilename(), "batch-resize.zip")
  const entries = unzipSync(
    new Uint8Array(await Bun.file((await dl.path())!).arrayBuffer()),
  )
  const report: BatchItem[] = JSON.parse(strFromU8(entries["manifest.json"]))
  assert.deepEqual(
    report.map((r) => r.output),
    ["pair-resized.png", "pair-resized-2.png", undefined],
  )
  assert.match(report[2].error!, /supported/)
  for (const [i, r] of report.slice(0, 2).entries()) {
    const bytes = entries[r.output!],
      header = new DataView(bytes.buffer, bytes.byteOffset)
    assert.equal(header.getUint32(16), i === 0 ? 80 : 40)
    assert.equal(header.getUint32(20), i === 0 ? 40 : 20)
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.reload()
  await page.getByLabel("Choose batch images").setInputFiles(image)
  await page.getByRole("button", { name: "Show tool options" }).click()
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Percent", exact: true })
    .click()
  await page
    .getByRole("dialog")
    .getByLabel("Scale (%)", { exact: true })
    .fill("75")
  await page.getByRole("button", { name: "Back to workspace" }).click()
  assert.equal(
    await page.getByRole("button", { name: "Download ZIP" }).count(),
    0,
  )
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  )
}
