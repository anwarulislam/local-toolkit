import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
export async function checkDataGrid(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    for (const id of ["csv-chart", "csv-studio", "csv-analyzer"]) {
      await p.goto(new URL("/tools/" + id + "/", url).href)
      await p.getByLabel("Open local dataset", { exact: true }).setInputFiles({
        name: "inventory.csv",
        mimeType: "text/csv",
        buffer: Buffer.from("group,qty\nRed,4\nBlue,3\nRed,4\n"),
      })
      if (id === "csv-chart") {
        await p.getByRole("img", { name: "Bar chart" }).locator("svg").waitFor()
        await p.getByRole("button", { name: "Line", exact: true }).click()
        await p.getByLabel("Measure", { exact: true }).click()
        await p.getByRole("option", { name: "Sum", exact: true }).click()
        await p
          .getByRole("img", { name: "Line chart" })
          .locator("svg")
          .waitFor()
        for (const f of ["PNG", "SVG"]) {
          const dl = p.waitForEvent("download")
          await p.getByRole("button", { name: f, exact: true }).click()
          const raw = await Bun.file((await (await dl).path())!).bytes()
          if (f === "PNG")
            assert.equal(
              new DataView(raw.buffer, raw.byteOffset).getUint32(0),
              0x89504e47,
            )
          else assert.match(new TextDecoder().decode(raw), /<svg/)
        }
      }
      if (id === "csv-analyzer")
        await p.getByText("2 unique", { exact: false }).first().waitFor()
      await p.getByRole("button", { name: "Table", exact: true }).click()
      await p.getByRole("button", { name: "Dedupe", exact: true }).click()
      await p.getByText("2 rows", { exact: true }).waitFor()
      await p.getByRole("button", { name: "Undo", exact: true }).click()
      await p.getByText("3 rows", { exact: true }).waitFor()
      const dl = p.waitForEvent("download")
      await p.getByRole("button", { name: "Download CSV", exact: true }).click()
      const f = await dl
      assert.equal(f.suggestedFilename(), "inventory.csv")
      assert.equal(
        (await Bun.file((await f.path())!).text()).match(/Red,4/g)?.length,
        2,
      )
    }
  } finally {
    await p.close()
  }
}
