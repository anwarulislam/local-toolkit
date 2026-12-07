import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
import { unzipSync, strFromU8 } from "fflate"
import { composerIds } from "../src/core/engines/compose-specs"
export async function checkCompose(browser: Browser, url: URL) {
  const p = await browser.newPage({ viewport: { width: 1360, height: 870 } })
  try {
    const imgs = await p.evaluate(() =>
        [
          [160, 100],
          [60, 130],
        ].map(([w, h], i) => {
          const c = document.createElement("canvas")
          c.width = w
          c.height = h
          const x = c.getContext("2d")!
          x.fillStyle = i ? "green" : "orange"
          x.fillRect(0, 0, w, h)
          return c.toDataURL().split(",")[1]
        }),
      ),
      fs = imgs.map((v, i) => ({
        name: i ? "tall.png" : "first.png",
        mimeType: "image/png",
        buffer: Buffer.from(v, "base64"),
      }))
    for (const id of composerIds) {
      await p.goto(new URL("/tools/" + id + "/", url).href)
      await p
        .getByLabel("Open local images")
        .setInputFiles(id === "image-split" ? fs[0] : fs)
      if (id === "sprite-sheet-generator") {
        await p
          .getByRole("button", { name: "Packed rows", exact: true })
          .click()
        await p.getByRole("tab", { name: "JSON", exact: true }).click()
        await p.waitForFunction(() =>
          document.querySelector("textarea")?.value.includes('"w": 164'),
        )
        const dl = p.waitForEvent("download")
        await p
          .getByRole("button", { name: "Download ZIP", exact: true })
          .click()
        const z = unzipSync(await Bun.file((await (await dl).path())!).bytes())
        assert.equal(
          JSON.parse(strFromU8(z["sprites.json"])).frames.first.frame.y,
          134,
        )
      } else if (id === "image-split") {
        await p.getByRole("button", { name: "2 × 2", exact: true }).click()
        const dl = p.waitForEvent("download")
        await p
          .getByRole("button", { name: "Download 4 tiles", exact: true })
          .click()
        const z = unzipSync(await Bun.file((await (await dl).path())!).bytes())
        assert.equal(Object.keys(z).length, 4)
        const t = z["first-04-r2c2.png"]
        assert.equal(new DataView(t.buffer, t.byteOffset).getUint32(16), 80)
      } else {
        const alt =
            id === "contact-sheet"
              ? "Contact sheet preview"
              : "Combined image preview",
          wh =
            id === "contact-sheet"
              ? [1560, 459]
              : id.endsWith("vertical")
                ? [60, 168]
                : [206, 100]
        await p.waitForFunction(
          ([a, w, h]) => {
            const i = document.querySelector<HTMLImageElement>(
              'img[alt="' + a + '"]',
            )
            return i?.naturalWidth === w && i?.naturalHeight === h
          },
          [alt, ...wh],
        )
        if (id === "image-combine") {
          await p.getByLabel("Move up tall.png").click()
          assert.equal(
            await p
              .locator(".compose-order li")
              .first()
              .getByTitle("tall.png")
              .count(),
            1,
          )
        }
      }
    }
  } finally {
    await p.close()
  }
}
