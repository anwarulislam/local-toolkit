import type { Browser } from "playwright-core"
export async function checkMeasure(browser: Browser, url: URL) {
  const p = await browser.newPage()
  const go = (id: string) => p.goto(new URL("/tools/" + id + "/", url).href)
  try {
    for (const id of ["clamp-generator", "responsive-font-calculator"]) {
      await go(id)
      await p.getByLabel("Preview viewport", { exact: true }).fill("1280")
      await p.getByText("1280px → 32px", { exact: true }).waitFor()
    }
    await go("type-scale")
    await p.getByRole("checkbox", { name: "Fluid sizes (clamp)" }).check()
    await p
      .getByLabel("CSS output")
      .filter({ hasText: "--text-lg: clamp(" })
      .waitFor()
    await go("spacing-calculator")
    await p.getByRole("button", { name: "Tailwind", exact: true }).click()
    await p.getByRole("cell", { name: "--space-0_5", exact: true }).waitFor()
    await go("viewport-calculator")
    await p.getByLabel("Value", { exact: true }).fill("10")
    await p.getByText("144px", { exact: true }).waitFor()
    await go("aspect-ratio")
    await p.getByRole("button", { name: "4:3", exact: true }).click()
    await p.getByLabel("Height", { exact: true }).fill("720")
    await p.getByText("960 × 720 = 4:3 (1.3333)", { exact: true }).waitFor()
    await go("resolution-calculator")
    await p.getByRole("button", { name: "Print size", exact: true }).click()
    await p.getByText("10 × 6.67 in", { exact: true }).waitFor()
  } finally {
    await p.close()
  }
}
