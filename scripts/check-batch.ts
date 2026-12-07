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

export async function checkBatchConverter(page: Page, base: URL, png: string) {
  await page.setViewportSize({ width: 1280, height: 880 })
  await page.goto(base.href)
  const image = {
    name: "pixel.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  }
  await page
    .getByLabel("Choose local files")
    .setInputFiles([image, { ...image, name: "second.png" }])
  await page
    .getByRole("button", { name: "Batch Converter", exact: true })
    .click()
  const side = page.getByRole("complementary", {
    name: "Batch Converter options",
  })
  await side.getByRole("button", { name: "JPEG", exact: true }).click()
  await side.getByLabel("JPEG background", { exact: true }).fill("#ff0000")
  await page.getByRole("button", { name: "Process 2 images" }).click()
  const dl = page.waitForEvent("download")
  await page.getByRole("button", { name: "Download ZIP" }).click()
  const zip = await dl
  assert.equal(zip.suggestedFilename(), "batch-convert.zip")
  const files = unzipSync(
    new Uint8Array(await Bun.file((await zip.path())!).arrayBuffer()),
  )
  for (const name of ["pixel-converted.jpg", "second-converted.jpg"]) {
    assert.deepEqual(files[name].slice(0, 3), new Uint8Array([255, 216, 255]))
  }
  const rgba = await page.evaluate(async (encoded) => {
    const blob = await (
        await fetch("data:image/jpeg;base64," + encoded)
      ).blob(),
      bmp = await createImageBitmap(blob)
    const canvas = new OffscreenCanvas(1, 1),
      ctx = canvas.getContext("2d")!
    ctx.drawImage(bmp, 0, 0)
    bmp.close()
    return [...ctx.getImageData(0, 0, 1, 1).data]
  }, Buffer.from(files["pixel-converted.jpg"]).toString("base64"))
  assert.ok(rgba[0] > 245 && rgba[1] < 10 && rgba[2] < 10)
}

export async function checkBatchCompressor(page: Page, base: URL, png: string) {
  await page.setViewportSize({ width: 1280, height: 880 })
  await page.goto(new URL("/tools/batch-compress/", base).href)
  const image = {
    name: "asset.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  }
  await page.getByLabel("Choose batch images").setInputFiles([image, image])
  await page.getByRole("button", { name: "Process 2 images" }).click()
  const dl = page.waitForEvent("download")
  await page.getByRole("button", { name: "Download ZIP" }).click()
  const zip = await dl
  assert.equal(zip.suggestedFilename(), "batch-compress.zip")
  const files = unzipSync(
    new Uint8Array(await Bun.file((await zip.path())!).arrayBuffer()),
  )
  const items: BatchItem[] = JSON.parse(strFromU8(files["manifest.json"]))
  for (const item of items) {
    const file = files[item.output!]
    assert.equal(strFromU8(file.slice(0, 4)), "RIFF")
    assert.equal(strFromU8(file.slice(8, 12)), "WEBP")
    assert.equal(item.bytes, file.length)
    assert.equal(item.inputBytes, image.buffer.length)
  }
  // Cancel as soon as the job starts, before the worker finishes on fast machines.
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const observer = new MutationObserver(() => {
          const cancel = document.querySelector<HTMLButtonElement>(
            'button[aria-label="Cancel processing"]',
          )
          if (cancel) {
            observer.disconnect()
            clearTimeout(timer)
            cancel.click()
            resolve()
          }
        })
        const timer = setTimeout(() => {
          observer.disconnect()
          reject(new Error("Cancel action did not appear"))
        }, 5000)
        observer.observe(document.body, {
          childList: true,
          subtree: true,
          attributes: true,
        })
        document
          .querySelector<HTMLButtonElement>(
            'button[aria-label="Process 2 images"]',
          )!
          .click()
      }),
  )
  await page.locator("main").getByText("Canceled", { exact: true }).waitFor()
  assert.equal(
    await page.getByRole("button", { name: "Download ZIP" }).count(),
    0,
  )
  await page.getByRole("button", { name: "Process 2 images" }).click()
  await page.getByRole("button", { name: "Download ZIP" }).waitFor()
  await verifyBatchSdk(page, png)
}

async function verifyBatchSdk(page: Page, encoded: string) {
  const actual = await page.evaluate(async (png) => {
    const path = "/sdk/index.js",
      sdk: typeof import("../src/core") = await import(path)
    const bytes = Uint8Array.from(atob(png), (c) => c.charCodeAt(0))
    const files = [
      new File([bytes], "source.png"),
      new File([bytes], "source.png"),
      new File(["invalid"], "broken.png"),
    ]
    const progress: number[] = []
    const r = await sdk.runTool(
      "batch-compress",
      files,
      {},
      {
        itemOptions: [
          null,
          { format: "PNG", resize: "Exact", width: 10, height: 9 },
        ],
        onItem: (v) => progress.push(v.index),
      },
    )
    const controller = new AbortController()
    let canceled = false,
      reports = 0
    try {
      await sdk.runTool(
        "batch-compress",
        files,
        {},
        {
          signal: controller.signal,
          onItem() {
            reports++
            controller.abort()
          },
        },
      )
    } catch (e) {
      canceled = e instanceof DOMException && e.name === "AbortError"
    }
    return {
      mime: r.mime,
      items: r.items,
      progress,
      canceled,
      reports,
      metrics: r.metrics,
    }
  }, encoded)
  assert.equal(actual.mime, "application/zip")
  assert.deepEqual(actual.progress, [0, 1, 2])
  assert.equal(actual.items?.[1].dimensions, "10 × 9 px")
  assert.equal(actual.metrics?.Exported, 2)
  assert.ok(actual.items?.[2].error)
  assert.equal(actual.canceled, true)
  assert.equal(actual.reports, 1)
}
