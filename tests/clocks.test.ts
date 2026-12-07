import { expect, test } from "bun:test"
import { runTool } from "../src/core"
test("stopwatch lap splits and timer boundaries use elapsed time", async () => {
  expect(
    (await runTool("stopwatch", "", { elapsed: "71428", laps: "[1320,71428]" }))
      .value,
  ).toBe("01:11.42\nLap 1\t00:01.32 / 00:01.32\nLap 2\t01:10.10 / 01:11.42")
  expect(
    (await runTool("timer", "", { minutes: 0, seconds: 4, elapsed: "2500" }))
      .value,
  ).toBe("00:02")
  expect(
    (await runTool("timer", "", { minutes: 0, seconds: 4, elapsed: "9000" }))
      .value,
  ).toBe("00:00")
  await expect(
    runTool("stopwatch", "", { elapsed: "2", laps: "[3]" }),
  ).rejects.toThrow("Laps")
})
test("Pomodoro advances through short and long breaks and resumes focus", async () => {
  for (const [sec, phase, round] of [
    [0, "Focus", 1],
    [60, "Short break", 1],
    [120, "Focus", 2],
    [420, "Long break", 4],
    [600, "Focus", 5],
  ] as const) {
    const r = await runTool("pomodoro-timer", "", {
      focus: 1,
      short: 1,
      long: 3,
      elapsed: String(sec * 1000),
    })
    expect(r.metrics?.Phase).toBe(phase)
    expect(r.metrics?.Round).toBe(round)
  }
})
