import { unzipSync, strFromU8 } from "fflate"
import assert from "node:assert/strict"
import type { Browser } from "playwright-core"
export async function checkGitTools(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    const go = (id: string) => p.goto(new URL("/tools/" + id + "/", url).href)
    for (const id of ["semver-parser", "semver-calculator"]) {
      await go(id)
      await p.getByLabel("Version", { exact: true }).fill("2.0.0-beta.4+abcdef")
      await p.getByText("2.0.0-beta.5", { exact: true }).waitFor()
      await p.getByText("abcdef", { exact: true }).waitFor()
    }
    await go("git-branch-name")
    await p.getByLabel("Description", { exact: true }).fill("Fix the Héader")
    await p
      .getByText("feature/APP-142-fix-the-header", { exact: true })
      .waitFor()
    await go("conventional-commit")
    await p.getByRole("checkbox", { name: "Breaking change" }).click()
    await p.getByLabel("What breaks", { exact: true }).fill("API renamed")
    await p
      .getByText(/BREAKING CHANGE: API renamed/)
      .first()
      .waitFor()
    await go("gitignore-generator")
    await p.getByLabel("Your own rules", { exact: true }).fill("*.telemetry")
    await p.locator("pre").filter({ hasText: "*.telemetry" }).waitFor()
    const dl = p.waitForEvent("download")
    await p.getByRole("button", { name: "Download .gitignore" }).click()
    const plain = await dl
    assert.match(plain.suggestedFilename(), /gitignore/)
    assert.match(await Bun.file((await plain.path())!).text(), /\*\.telemetry/)
    const zipped = p.waitForEvent("download")
    await p.getByRole("button", { name: "Download ZIP" }).click()
    const archive = unzipSync(
      new Uint8Array(
        await Bun.file((await (await zipped).path())!).arrayBuffer(),
      ),
    )
    assert.match(strFromU8(archive[".gitignore"]), /\*\.telemetry/)
    await go("git-commands")
    await p
      .getByLabel("Search commands", { exact: true })
      .fill("sparse-checkout")
    await p
      .getByRole("heading", { name: "git sparse-checkout set <dir>" })
      .waitFor()
  } finally {
    await p.close()
  }
}
