import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
export async function checkClocks(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    const go = async (id: string) => {
      await p.goto(new URL("/tools/" + id + "/", url).href)
      await p.getByRole("navigation", { name: "Clock tools" }).waitFor()
    }
    await go("stopwatch")
    await p.clock.install()
    await p.getByRole("button", { name: "Start", exact: true }).click()
    await p.clock.fastForward(1500)
    await p.getByRole("button", { name: "Lap", exact: true }).click()
    await p.getByRole("cell", { name: "Lap 1", exact: true }).waitFor()
    await p.getByRole("button", { name: "Pause", exact: true }).click()
    const held = await p.getByLabel("Clock display").innerText()
    await p.clock.fastForward(2000)
    assert.equal(await p.getByLabel("Clock display").innerText(), held)
    await p.getByRole("button", { name: "Reset", exact: true }).click()
    assert.equal(await p.getByLabel("Clock display").innerText(), "00:00.00")
    await go("timer")
    await p.getByLabel("Minutes", { exact: true }).fill("0")
    await p.getByLabel("Seconds", { exact: true }).fill("1")
    await p.getByRole("button", { name: "Start", exact: true }).click()
    await p.clock.fastForward(1800)
    await p.getByText("TIME’S UP", { exact: true }).first().waitFor()
    await go("pomodoro-timer")
    await p.getByLabel("Focus (min)", { exact: true }).fill("1")
    await p.getByRole("button", { name: "Start", exact: true }).click()
    await p.clock.fastForward(61000)
    await p
      .getByText("Round 1 · Short break", { exact: true })
      .first()
      .waitFor()
  } finally {
    await p.close()
  }
}
