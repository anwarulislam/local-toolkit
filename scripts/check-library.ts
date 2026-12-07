import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
import { tools } from "../src/catalog"
export async function checkLibrary(browser: Browser, url: URL) {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  })
  try {
    const p = await ctx.newPage(),
      errors: string[] = []
    p.on("pageerror", (e) => errors.push(e.message))
    const goto = async (path: string) => {
      await p.goto(new URL(path, url).href)
    }
    const search = async () => {
      await p.getByRole("button", { name: "Search tools", exact: true }).click()
      const dlg = p.getByRole("dialog", { name: "Search Local Toolkit" })
      await dlg.waitFor()
      return dlg
    }
    await goto("/")
    await p.getByRole("button", { name: "Full catalog" }).click()
    assert.equal(
      await p.locator("#directory [data-tool-icon]").count(),
      tools.length,
    )
    let dlg = await search()
    assert.match(await dlg.getByRole("option").first().innerText(), /Images/)
    const selected = dlg.locator('[cmdk-item][aria-selected="true"]')
    await p.keyboard.press("ArrowDown")
    assert.equal(
      await selected.evaluate((el) => getComputedStyle(el).transitionDuration),
      "0s",
    )
    const combo = dlg.getByRole("combobox")
    await combo.fill("xxyyzznoresults")
    await dlg.getByText(/No matches/).waitFor()
    await combo.fill("image resiz")
    await p.keyboard.press("Enter")
    await p.waitForURL("**/tools/image-resize/")
    await p.getByRole("button", { name: "Add to favorites" }).click()
    await goto("/favorites/")
    await p
      .getByRole("main")
      .getByRole("link", { name: /Image Resizer/ })
      .click()
    await p.waitForURL("**/tools/image-resize/")
    // A client navigation can update the URL before the visit effect runs.
    await p.waitForFunction(() => {
      const state = JSON.parse(
        localStorage.getItem("local-toolkit:library:v1") ?? "{}",
      )
      return state.visits?.["image-resize"]?.count === 2
    })
    // Use a plain file to exercise metadata-only reopening and optional saved copies.
    await goto("/tools/file-inspector/")
    const input = p.getByLabel("Open a local file"),
      file = {
        name: "notes.txt",
        mimeType: "text/plain",
        buffer: Buffer.from("Library round trip"),
      }
    await input.setInputFiles(file)
    await p.getByText(file.name, { exact: true }).waitFor()
    await goto("/recent/")
    await p
      .locator("main")
      .getByText(/opened 2×/)
      .waitFor()
    await p.locator(".recent-files button").first().click()
    await p.waitForURL("**/tools/file-inspector/")
    await p.getByText("Choose notes.txt again to continue.").waitFor()
    await goto("/settings/")
    await p.getByRole("switch", { name: "Keep copies of recent files" }).check()
    await goto("/tools/file-inspector/")
    await input.setInputFiles({ ...file, name: "saved.txt" })
    await p.waitForFunction(() =>
      JSON.parse(localStorage.getItem("local-toolkit:library:v1")!).files.some(
        (f: { saved: boolean }) => f.saved,
      ),
    )
    await goto("/recent/")
    await p.reload()
    dlg = await search()
    assert.match(
      await dlg.getByRole("option").first().innerText(),
      /Image Resizer/,
    )
    await dlg.getByRole("combobox").fill("saved.txt")
    await p.keyboard.press("Enter")
    await p.waitForURL("**/tools/file-inspector/")
    await p.getByRole("button", { name: "Run tool" }).click()
    assert.equal(
      JSON.parse(await p.getByTestId("result").innerText()).name,
      "saved.txt",
    )
    // Disabling copies must purge IndexedDB while retaining the history row.
    await p.waitForFunction(() =>
      JSON.parse(localStorage.getItem("local-toolkit:library:v1")!).files.some(
        (f: { saved: boolean }) => f.saved,
      ),
    )
    await goto("/settings/")
    await p
      .getByRole("switch", { name: "Keep copies of recent files" })
      .uncheck()
    await p.waitForFunction(
      async () =>
        await new Promise<boolean>((resolve, reject) => {
          const open = indexedDB.open("local-toolkit-recent")
          open.onerror = () => reject(open.error)
          open.onsuccess = () => {
            const db = open.result,
              req = db.transaction("copies").objectStore("copies").count()
            req.onsuccess = () => {
              db.close()
              resolve(req.result === 0)
            }
            req.onerror = () => {
              db.close()
              reject(req.error)
            }
          }
        }),
    )
    await goto("/recent/")
    await p
      .getByRole("button", { name: "Remove saved.txt from recent files" })
      .click()
    await p.getByRole("button", { name: "Clear history" }).click()
    await p.getByRole("heading", { name: "Nothing here yet" }).waitFor()
    await goto("/favorites/")
    await p
      .locator("main")
      .getByRole("link", { name: /Image Resizer/ })
      .click()
    await p.getByRole("button", { name: "Remove from favorites" }).click()
    await goto("/favorites/")
    await p.getByRole("heading", { name: "No favorites yet" }).waitFor()
    await p.setViewportSize({ width: 390, height: 844 })
    await p.getByRole("button", { name: "Browse navigation" }).click()
    await p.getByRole("button", { name: "Search tools", exact: true }).click()
    dlg = p.getByRole("dialog", { name: "Search Local Toolkit" })
    await dlg.waitFor()
    assert.ok((await dlg.boundingBox())!.width <= 390)
    await p.keyboard.press("Escape")
    await dlg.waitFor({ state: "detached" })
    assert.deepEqual(errors, [])
  } finally {
    await ctx.close()
  }
}
