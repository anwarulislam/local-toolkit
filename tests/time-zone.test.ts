import { test, expect } from "bun:test"
import { runTool } from "../src/core"
test("Unix precision and IANA time zone conversions handle daylight saving", async () => {
  expect(
    JSON.parse(
      String(
        (
          await runTool("unix-timestamp", "1719853200123456789", {
            unit: "ns",
            zone: "UTC",
          })
        ).value,
      ),
    ).iso,
  ).toBe(new Date(1719853200123).toISOString())
  const a = JSON.parse(
    String(
      (
        await runTool("timezone-converter", "2024-07-01T09:00", {
          zone: "America/New_York",
        })
      ).value,
    ),
  )
  expect(a.iso).toBe("2024-07-01T13:00:00.000Z")
  await expect(
    runTool("world-clock", "2024-03-10T02:30", { zone: "America/New_York" }),
  ).rejects.toThrow("does not exist")
})
test("cron calculates weekdays, aliases and seconds from a fixed time", async () => {
  const o = { zone: "UTC", time: Date.parse("2025-01-03T10:00:00Z") },
    r = JSON.parse(
      String((await runTool("cron-helper", "0 9 * * 1-5", o)).value),
    )
  expect(r.times[0]).toBe("2025-01-06T09:00:00.000Z")
  expect(
    JSON.parse(String((await runTool("cron-helper", "@daily", o)).value)).times,
  ).toHaveLength(8)
})
