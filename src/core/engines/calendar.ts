import {
  addDays,
  addBusinessDays,
  differenceInCalendarDays,
  differenceInMonths,
  intervalToDuration,
  isWeekend,
  format,
  getISOWeek,
  getISOWeekYear,
  getISOWeeksInYear,
  getDayOfYear,
  isLeapYear,
  startOfISOWeek,
  parseISO,
  isValid,
} from "date-fns"
import { calInputs } from "./calendar-specs"
import { compact, durationRows, parts } from "./time-duration"
import type { Engine, Options } from "../types"
import type { Reading } from "./worksheet"
const day = (d: Date) => format(d, "yyyy-MM-dd"),
  dateTime = (d: Date) => format(d, "yyyy-MM-dd'T'HH:mm"),
  long = (d: Date) => format(d, "EEEE, MMMM d, yyyy")
export function calendarDefaults(id: string, now: Date): Options {
  const o: Options = Object.fromEntries(
    calInputs[id].map((f) => [f.key, f.initial || ""]),
  )
  if ("from" in o) o.from = day(now)
  if ("to" in o) o.to = day(addDays(now, id === "working-days" ? 30 : 100))
  if ("year" in o) o.year = String(now.getFullYear())
  if ("date" in o)
    o.date =
      id === "week-number"
        ? day(now)
        : id === "countdown-timer"
          ? now.getFullYear() + 1 + "-01-01T00:00"
          : dateTime(id === "relative-time" ? addDays(now, -3) : now)
  return o
}
function date(raw: string, dt = false) {
  if (
    !raw ||
    !(dt ? /^\d{4}-\d\d-\d\dT\d\d:\d\d/ : /^\d{4}-\d\d-\d\d$/).test(raw)
  )
    throw new Error(
      "Enter a valid " + (dt ? "date and time." : "calendar date."),
    )
  const d = parseISO(raw)
  if (!isValid(d)) throw new Error("Enter a valid date.")
  return d
}
const int = (val: unknown, max: number) => {
  const n = Number(val)
  if (!String(val).trim() || !Number.isSafeInteger(n) || Math.abs(n) > max)
    throw new Error("Enter a whole number within ±" + max + ".")
  return n
}
function weekdays(a: Date, b: Date) {
  const n = Math.max(0, differenceInCalendarDays(b, a)),
    w = Math.floor(n / 7)
  let c = w * 5
  for (let i = 0; i < n % 7; i++) if (!isWeekend(addDays(a, i))) c++
  return c
}
export function calendarRows(
  id: string,
  given: Options,
  now = new Date(),
): Reading[] {
  if (given.now) {
    now = new Date(String(given.now))
    if (!isValid(now)) throw new Error("Enter a valid reference time.")
  }
  const defaults = calendarDefaults(id, now),
    o = {
      ...defaults,
      ...Object.fromEntries(
        Object.entries(given).filter(([k, v]) => v !== "" || !defaults[k]),
      ),
    },
    s = (k: string) => String(o[k] ?? "")
  if (id.endsWith("duration-calculator") || id === "time-calculator")
    return durationRows(id, { ...defaults, ...given })
  if (id === "add-days") {
    const dt = addDays(date(s("from")), int(o.days, 365000))
    return [["Resulting date", day(dt), long(dt)]]
  }
  if (id === "date-difference" || id === "working-days") {
    const start = date(s("from")),
      end = date(s("to")),
      a = start < end ? start : end,
      b = start < end ? end : start,
      n = differenceInCalendarDays(b, a)
    if (id === "date-difference") {
      const span = intervalToDuration({ start: a, end: b }),
        short =
          [
            span.years ? span.years + "y" : "",
            span.months ? span.months + "m" : "",
            span.days ? span.days + "d" : "",
          ]
            .filter(Boolean)
            .join(" ") || "0d"
      return [
        ["Difference", short],
        ["Total days", String(n)],
        ["Weeks", String(+(n / 7).toFixed(2))],
        [
          "Business days",
          String(weekdays(a, b)),
          "Mon–Fri, excluding the end date; holidays not counted",
        ],
        ["Hours", (n * 24).toLocaleString("en-US")],
      ]
    }
    const list = [
      ...new Set(
        s("holidays")
          .split(/[\s,]+/)
          .filter(Boolean),
      ),
    ]
      .map((v) => date(v))
      .filter((d) => !isWeekend(d))
      .sort((a, b) => +a - +b)
    const hol = list.filter((d) => d >= a && d <= b).length,
      week = weekdays(a, addDays(b, 1)),
      add = int(o.add, 100000),
      dir = add < 0 ? -1 : 1
    let result = addBusinessDays(start, add)
    for (const h of dir > 0 ? list : list.toReversed()) {
      if (dir > 0 ? h > start && h <= result : h < start && h >= result)
        result = addBusinessDays(result, dir)
    }
    return [
      [
        "Working days",
        String(week - hol),
        "Mon–Fri" +
          (hol ? ", minus " + hol + " holiday" + (hol === 1 ? "" : "s") : ""),
      ],
      ["Calendar days", String(n + 1)],
      ["Weekend days", String(n + 1 - week)],
      [
        Math.abs(add) +
          " working days " +
          (dir > 0 ? "after " : "before ") +
          day(start),
        long(result),
      ],
    ]
  }
  if (id === "age-calculator") {
    const birth = date(s("birth")),
      asOf = date(s("asOf") || day(now))
    if (asOf < birth)
      throw new Error("The end date must be on or after the date of birth.")
    const diff = intervalToDuration({ start: birth, end: asOf }),
      n = differenceInCalendarDays(asOf, birth),
      years = diff.years || 0,
      next = new Date(asOf.getFullYear(), birth.getMonth(), birth.getDate())
    if (next < asOf)
      next.setFullYear(
        next.getFullYear() + 1,
        birth.getMonth(),
        birth.getDate(),
      )
    const until = differenceInCalendarDays(next, asOf)
    return [
      [
        "Age",
        years +
          " years, " +
          (diff.months || 0) +
          " months, " +
          (diff.days || 0) +
          " days",
      ],
      [
        "Total",
        n.toLocaleString("en-US"),
        "days · " +
          Math.floor(n / 7).toLocaleString("en-US") +
          " weeks · " +
          differenceInMonths(asOf, birth) +
          " months",
      ],
      [
        "Next birthday",
        until ? "in " + until + " days" : "Today",
        long(next) +
          " (turns " +
          (next.getFullYear() - birth.getFullYear()) +
          ")",
      ],
      ["Born on a", format(birth, "EEEE")],
    ]
  }
  const d = date(s("date"), id !== "week-number"),
    wk = getISOWeek(d),
    wy = getISOWeekYear(d),
    iso = wy + "-W" + String(wk).padStart(2, "0") + "-" + (d.getDay() || 7)
  if (id === "week-number") {
    const year = int(o.year, 9999),
      week = int(o.week, 53),
      jan = parseISO(String(year).padStart(4, "0") + "-01-04")
    if (year < 1 || week < 1 || week > getISOWeeksInYear(jan))
      throw new Error("That ISO week does not exist in the selected year.")
    const first = addDays(startOfISOWeek(jan), (week - 1) * 7),
      last = addDays(first, 6)
    return [
      ["ISO week", "W" + wk, iso],
      [
        "Day of year",
        String(getDayOfYear(d)),
        "of " + (isLeapYear(d) ? 366 : 365),
      ],
      ["Weeks in ISO year", String(getISOWeeksInYear(d))],
      ["Quarter", "Q" + (1 + Math.floor(d.getMonth() / 3))],
      [
        "Week " + week + " of " + year,
        format(first, "MMM d") + " – " + format(last, "MMM d, yyyy"),
        "Monday to Sunday",
      ],
    ]
  }
  if (id === "iso-8601-formatter")
    return [
      ["ISO 8601 (UTC)", d.toISOString()],
      ["ISO 8601 (local offset)", format(d, "yyyy-MM-dd'T'HH:mm:ssxxx")],
      ["Date only", day(d)],
      ["ISO week date", iso],
      [
        "Ordinal date",
        d.getFullYear() + "-" + String(getDayOfYear(d)).padStart(3, "0"),
      ],
      ["RFC 2822 / HTTP", d.toUTCString()],
      ["Unix seconds", String(Math.floor(+d / 1000))],
      ["Unix milliseconds", String(+d)],
      ["Locale", d.toLocaleString("en-US")],
    ]
  const sec = Math.trunc((+d - +now) / 1000),
    abs = Math.abs(sec)
  if (id === "relative-time") {
    const u =
      abs < 60
        ? ["second", 1]
        : abs < 3600
          ? ["minute", 60]
          : abs < 86400
            ? ["hour", 3600]
            : abs < 2592000
              ? ["day", 86400]
              : abs < 31536000
                ? ["month", 2629800]
                : ["year", 31557600]
    return [
      [
        "Relative to now",
        new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(
          Math.round(sec / Number(u[1])),
          u[0] as Intl.RelativeTimeFormatUnit,
        ),
      ],
      ["Exact difference", compact(sec)],
      ["Total hours", (abs / 3600).toFixed(1)],
    ]
  }
  return [
    [
      (sec < 0 ? "Since " : "Until ") + (s("event") || "event"),
      parts(sec).join(" "),
    ],
    ["Date", long(d)],
    [
      "Working days left",
      sec < 0 ? "-" : String(weekdays(now, addDays(d, 1))),
      "Mon–Fri",
    ],
  ]
}
export const runCalendar: Engine = (_, o, id) => {
  const rows = calendarRows(id, o)
  return {
    value: rows
      .map(([k, v, d]) => k + ": " + v + (d ? " (" + d + ")" : ""))
      .join("\n"),
    filename: id + ".txt",
    mime: "text/plain",
    metrics: Object.fromEntries(rows.map(([k, v]) => [k, v])),
  }
}
