import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
import { palettes } from "../src/core/themes"
export async function checkNavigation(browser: Browser, base: URL) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  })
  try {
    const p = await context.newPage()
    const errors: string[] = []
    p.on("pageerror", (e) => errors.push(e.message))
    await p.goto(new URL("/settings/", base).href)
    const main = p.locator("main"),
      rail = p.getByRole("complementary", { name: "App navigation" })
    assert.equal(
      await rail.getByRole("button", { name: "Open files" }).count(),
      0,
    )
    assert.ok(
      await main
        .getByRole("radio", { name: "System", exact: true })
        .isChecked(),
    )
    const light = main.getByRole("radio", { name: "Light", exact: true })
    await light.click()
    await light.press("ArrowRight")
    assert.ok(
      await main.getByRole("radio", { name: "Dark", exact: true }).isChecked(),
    )
    const paints = new Set<string>()
    for (const { id, name } of palettes) {
      await main.getByRole("radio", { name, exact: true }).click()
      for (const mode of ["Light", "Dark"]) {
        await main.getByRole("radio", { name: mode, exact: true }).click()
        await p.waitForFunction(
          ({ id, dark }) =>
            document.documentElement.dataset.palette === id &&
            document.documentElement.classList.contains("dark") === dark,
          { id, dark: mode === "Dark" },
        )
        paints.add(
          await p
            .locator("body")
            .evaluate((e) => getComputedStyle(e).backgroundColor),
        )
      }
    }
    assert.equal(paints.size, palettes.length * 2)
    await main.getByRole("radio", { name: "System", exact: true }).click()
    await p.emulateMedia({ colorScheme: "light" })
    await p.waitForFunction(
      () => !document.documentElement.classList.contains("dark"),
    )
    await p.emulateMedia({ colorScheme: "dark" })
    await p.waitForFunction(() =>
      document.documentElement.classList.contains("dark"),
    )
    await p.reload()
    await p.waitForFunction(
      () =>
        document.documentElement.dataset.palette === "berry" &&
        document.documentElement.classList.contains("dark"),
    )
    // Observe the spring between its endpoints using animation frames.
    const widths = await p.evaluate(async () => {
      const aside = document.querySelector<HTMLElement>(".app-sidebar")!
      aside
        .querySelector<HTMLButtonElement>(
          'button[aria-label="Collapse navigation"]',
        )!
        .click()
      const widths: number[] = []
      for (let i = 0; i < 90; i++) {
        await new Promise(requestAnimationFrame)
        widths.push(aside.getBoundingClientRect().width)
        if (widths.length > 2 && widths.at(-1) === 64) break
      }
      return widths
    })
    assert.ok(widths.some((w) => w > 65 && w < 247))
    assert.equal(Math.round(widths.at(-1)!), 64)
    const compactSearch = rail.getByRole("button", {
      name: "Search tools",
      exact: true,
    })
    for (const control of [
      compactSearch,
      rail.getByRole("link", { name: "Home", exact: true }),
      rail.getByRole("button", { name: "Images tools", exact: true }),
      rail.getByRole("button", { name: "Expand navigation" }),
    ]) {
      const [bounds, box, icon] = await Promise.all([
        rail.boundingBox(),
        control.boundingBox(),
        control.locator("svg").first().boundingBox(),
      ])
      assert.ok(bounds && box && icon)
      assert.ok(
        box.x >= bounds.x && box.x + box.width <= bounds.x + bounds.width,
        "compact control must fit inside the rail",
      )
      assert.ok(
        Math.abs(icon.x + icon.width / 2 - (bounds.x + bounds.width / 2)) <= 1,
        "compact icons must share one center line",
      )
    }
    await compactSearch.click()
    await p.getByRole("dialog", { name: "Search Local Toolkit" }).waitFor()
    await p.keyboard.press("Escape")
    await p.reload()
    await p.getByRole("button", { name: "Expand navigation" }).waitFor()
    await p.emulateMedia({ reducedMotion: "reduce" })
    await main.getByRole("switch", { name: "Expanded sidebar" }).check()
    await p.waitForFunction(
      () =>
        document.querySelector(".app-sidebar")!.getBoundingClientRect()
          .width === 248,
    )
    await p.emulateMedia({ reducedMotion: "no-preference" })
    const images = rail.getByRole("button", { name: "Images tools" })
    await images.hover()
    const input = p.getByPlaceholder("Search images tools…")
    await p.waitForFunction(
      () =>
        document.activeElement?.getAttribute("placeholder") ===
        "Search images tools…",
    )
    await p.keyboard.type("batch")
    const result = p.locator(".category-flyout [cmdk-item][aria-selected=true]")
    const first = await result.innerText()
    await p.keyboard.press("ArrowDown")
    assert.notEqual(await result.innerText(), first)
    await p.keyboard.press("ArrowUp")
    assert.equal(await result.innerText(), first)
    assert.equal(
      await result.evaluate((el) => getComputedStyle(el).transitionDuration),
      "0s",
    )
    await input.fill("no-match-zz")
    await p.getByText("No matching tools. Try another search.").waitFor()
    await input.fill("batch reszie")
    await input.press("Enter")
    await p.waitForURL("**/tools/batch-resize/")
    await p.mouse.move(900, 750)
    await rail.getByRole("button", { name: "PDF tools" }).focus()
    await p.keyboard.press("Enter")
    const pdf = p.getByPlaceholder("Search pdf tools…")
    await pdf.waitFor()
    assert.ok(await pdf.evaluate((el) => el === document.activeElement))
    await pdf.press("Escape")
    await pdf.waitFor({ state: "hidden" })
    await rail.getByRole("link", { name: "Contact", exact: true }).click()
    await p.waitForURL("**/contact/")
    assert.equal(await main.getByRole("link", { name: /by email/ }).count(), 3)
    await p.setViewportSize({ width: 390, height: 844 })
    await p.getByRole("button", { name: "Browse navigation" }).click()
    const sheet = p.getByRole("dialog")
    await sheet.getByRole("button", { name: "Images tools" }).click()
    await sheet.getByPlaceholder("Search images tools…").fill("image resizer")
    await sheet.getByRole("option", { name: /Image Resizer/ }).click()
    await p.waitForURL("**/tools/image-resize/")
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    )
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
}
