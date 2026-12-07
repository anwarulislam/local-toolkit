import { expect, test } from "bun:test"
import { runTool } from "../src/core"
test("calendar arithmetic across leap days and ISO week years", async () => {
  expect(
    (
      await runTool("date-difference", "", {
        from: "2024-02-28",
        to: "2024-03-04",
      })
    ).metrics?.["Business days"],
  ).toBe("3")
  expect(
    (await runTool("add-days", "", { from: "2024-03-01", days: "-1" }))
      .metrics?.["Resulting date"],
  ).toBe("2024-02-29")
  expect(
    (
      await runTool("week-number", "", {
        date: "2021-01-01",
        year: "2020",
        week: "53",
      })
    ).metrics?.["ISO week"],
  ).toBe("W53")
  expect(
    (
      await runTool("age-calculator", "", {
        birth: "2000-02-29",
        asOf: "2024-03-01",
      })
    ).metrics?.Age,
  ).toBe("24 years, 0 months, 1 days")
  await expect(
    runTool("week-number", "", { year: "2021", week: "53" }),
  ).rejects.toThrow("does not exist")
})
test("business dates skip holidays in both directions", async () => {
  const r = await runTool("working-days", "", {
    from: "2024-02-28",
    to: "2024-03-04",
    holidays: "2024-03-01",
    add: "10",
  })
  expect(r.metrics?.["Working days"]).toBe("3")
  expect(r.metrics?.["10 working days after 2024-02-28"]).toBe(
    "Thursday, March 14, 2024",
  )
  expect(
    (
      await runTool("working-days", "", {
        from: "2024-03-04",
        holidays: "2024-03-01",
        add: "-1",
      })
    ).metrics?.["1 working days before 2024-03-04"],
  ).toBe("Thursday, February 29, 2024")
})
test("duration operations and reference time are usable without a DOM", async () => {
  expect(
    (await runTool("duration-calculator", "", { d1: "PT2H5M" })).metrics?.Total,
  ).toBe("4h 25m")
  expect((await runTool("time-calculator")).metrics?.Total).toBe("3:30:00")
  expect(
    (
      await runTool("relative-time", "", {
        date: "2024-01-01T12:00",
        now: "2024-01-04T12:00",
      })
    ).metrics?.["Relative to now"],
  ).toBe("3 days ago")
  expect(
    (await runTool("iso-8601-formatter", "", { date: "2024-02-29T12:34" }))
      .metrics?.["Ordinal date"],
  ).toBe("2024-060")
  expect(
    (
      await runTool("countdown-timer", "", {
        date: "2024-01-04T13:23",
        now: "2024-01-01T12:00",
        event: "Test",
      })
    ).metrics?.["Until Test"],
  ).toBe("3 1 23 0")
})
