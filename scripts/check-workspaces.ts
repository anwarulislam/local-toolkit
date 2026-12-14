// Check both layouts of every exported tool, including routes without a dedicated flow test.
import assert from "node:assert/strict"
import { libraryKey } from "../src/core/themes"
import { liveIds } from "../src/core/manifest"
import { startPreview } from "./preview"
import { launchTestBrowser } from "./test-browser"

const server = await startPreview(0)
const { browser, close } = await launchTestBrowser()
const issues = new Map<string, string[]>()
function report(issue: string, id: string) {
  const list = issues.get(issue) ?? []
  list.push(id)
  issues.set(issue, list)
}
let next = 0
async function inspect() {
  const page = await browser.newPage({ reducedMotion: "reduce" })
  page.setDefaultTimeout(10000)
  page.on("pageerror", (error) => report(error.message, page.url()))
  const desktop = { width: 1360, height: 900 }
  const phone = { width: 375, height: 812 }
  while (next < liveIds.length) {
    const id = liveIds[next++]
    try {
      await inspectRoute(id)
    } catch (error) {
      throw new Error("Workspace checks failed for " + id, { cause: error })
    }
  }
  await page.close()
  async function inspectRoute(id: string) {
    await page.setViewportSize(desktop)
    await page.goto(new URL("/tools/" + id + "/", server.url).href)
    await page.locator("#main").waitFor()
    // Wait for the visit effect so we exercise the hydrated workspace.
    await page.waitForFunction(
      ({ slug, key }) =>
        JSON.parse(localStorage.getItem(key) ?? "{}").recent?.[0] === slug,
      { slug: id, key: libraryKey },
    )
    if (id === "curl-converter") {
      const dialog = page.getByRole("dialog", {
        name: "Import a cURL command",
      })
      await dialog.waitFor()
      await page.keyboard.press("Escape")
      await dialog.waitFor({ state: "hidden" })
    }
    for (const viewport of [desktop, phone]) {
      if (viewport === phone) await page.setViewportSize(phone)
      const errors = await page.evaluate(async () => {
        await new Promise(requestAnimationFrame)
        const errors = []
        if (document.documentElement.scrollWidth > innerWidth + 1)
          errors.push("Document overflow")
        const title = document.querySelector("h1")
        if (!title?.textContent?.trim() || !title.getBoundingClientRect().width)
          errors.push("Missing title")
        if (!document.title.includes("Local Toolkit"))
          errors.push("Missing page title")
        const controls = document.querySelectorAll<HTMLElement>(
          ".bench :is(button,a,input,textarea,[role=slider])",
        )
        for (const el of controls) {
          if (
            !el.getClientRects().length ||
            el.closest('[aria-hidden="true"],[inert]')
          )
            continue
          if (el.matches("input[type=hidden]")) continue
          if (
            !el.textContent?.trim() &&
            !el.getAttribute("aria-label") &&
            !el.getAttribute("aria-labelledby") &&
            !el.title &&
            !el.querySelector("img[alt]") &&
            !el.closest("label") &&
            !(el as HTMLInputElement).labels?.length
          )
            errors.push(
              "Unnamed " +
                el.tagName +
                " " +
                (el.getAttribute("data-slot") || el.getAttribute("type") || ""),
            )
        }
        return Array.from(new Set(errors))
      })
      for (const e of errors) report(viewport.width + " " + e, id)
      if (viewport === desktop) {
        const related = page.getByRole("button", {
          name: "Related tools",
          exact: true,
        })
        await related.press("Enter")
        await page.waitForFunction(
          () =>
            document.activeElement?.matches(
              '[role="dialog"] [role="combobox"]',
            ) && document.querySelector('[role="dialog"] [role="option"]'),
        )
        await page.keyboard.press("Escape")
        await page.waitForFunction(
          () =>
            document.activeElement?.matches("[data-related]") &&
            !document.querySelector('[role="dialog"]'),
        )
      }
    }
  }
}
try {
  await Promise.all([inspect(), inspect(), inspect()])
  for (const [issue, ids] of issues)
    console.error(issue, ids.length, ids.slice(0, 15).join(", "))
  assert.equal(issues.size, 0)
  console.info(
    "Checked keyboard navigation and desktop and mobile layouts of " +
      liveIds.length +
      " tools.",
  )
} finally {
  await close()
  server.stop(true)
}
