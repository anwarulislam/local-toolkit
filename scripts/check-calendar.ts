import type { Browser } from "playwright-core"
import { calendarIds } from "../src/core/engines/calendar-specs"
export async function checkCalendar(browser: Browser, url: URL) {
  const p = await browser.newPage({ timezoneId: "Asia/Dhaka" })
  try {
    for (const id of calendarIds) {
      await p.goto(new URL("/tools/" + id + "/", url).href)
      const set = (label: string, s: string) =>
        p.getByLabel(label, { exact: true }).fill(s)
      let expected = ""
      switch (id) {
        case "date-difference":
          await set("Start date", "2024-02-28")
          await set("End date", "2024-03-04")
          expected = "5d"
          break
        case "add-days":
          await set("Date", "2024-03-01")
          await set("Days to add", "-1")
          expected = "2024-02-29"
          break
        case "working-days":
          await set("From", "2024-02-28")
          await set("To (inclusive)", "2024-03-04")
          await set("Holidays to skip (optional)", "2024-03-01")
          expected = "Thursday, March 14, 2024"
          break
        case "age-calculator":
          await set("Date of birth", "2000-02-29")
          await set("Age on (optional)", "2024-03-01")
          expected = "24 years, 0 months, 1 days"
          break
        case "week-number":
          await set("Date", "2021-01-01")
          expected = "W53"
          break
        case "iso-8601-formatter":
          await set("Date and time (local)", "2024-02-29T12:34")
          expected = "2024-02-29T06:34:00.000Z"
          break
        case "relative-time":
          await set("Date and time", "2024-02-29T12:34")
          expected = "Exact difference"
          break
        case "countdown-timer":
          await set("Event", "Demo")
          await set("Date and time", "2000-01-01T12:34")
          expected = "Since Demo"
          break
        case "duration-calculator":
          await set("Duration 1", "PT2H5M")
          expected = "4h 25m"
          break
        case "time-calculator":
          await p
            .getByRole("button", { name: "Add duration", exact: true })
            .click()
          await set("Duration 4", "45m")
          expected = "4:15:00"
          break
      }
      await p.getByText(expected, { exact: true }).first().waitFor()
    }
  } finally {
    await p.close()
  }
}
