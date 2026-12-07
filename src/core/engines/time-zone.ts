import { TZDate, tzOffset } from "@date-fns/tz"
import { getDayOfYear, getISOWeek, formatDistanceToNow } from "date-fns"
import { CronExpressionParser } from "cron-parser/dist/CronExpressionParser"
import cronstrue from "cronstrue"
import type { Engine, Result } from "../types"
export function wallDate(s: string, zone: string) {
  const m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)(?::(\d\d))?$/.exec(s)
  if (!m) throw new Error("Enter a date and time.")
  const dt = new TZDate(
    +m[1],
    +m[2] - 1,
    +m[3],
    +m[4],
    +m[5],
    +(m[6] || 0),
    zone,
  )
  if (
    !Number.isFinite(+dt) ||
    dt.getFullYear() !== +m[1] ||
    dt.getMonth() !== +m[2] - 1 ||
    dt.getDate() !== +m[3] ||
    dt.getHours() !== +m[4] ||
    dt.getMinutes() !== +m[5]
  )
    throw new Error("That local time does not exist in this time zone.")
  return new Date(+dt)
}
export function wallInput(d: Date, zone: string, sec = false) {
  const f = new Intl.DateTimeFormat("en-CA", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: sec ? "2-digit" : undefined,
      hourCycle: "h23",
    }),
    p = Object.fromEntries(f.formatToParts(d).map((v) => [v.type, v.value]))
  return (
    p.year +
    "-" +
    p.month +
    "-" +
    p.day +
    "T" +
    p.hour +
    ":" +
    p.minute +
    (sec ? ":" + p.second : "")
  )
}
export function displayZones() {
  return [
    ...new Set([
      "UTC",
      Intl.DateTimeFormat().resolvedOptions().timeZone,
      ...Intl.supportedValuesOf("timeZone"),
    ]),
  ].sort()
}
const fmt = (d: Date, zone: string, opt: Intl.DateTimeFormatOptions) =>
  d.toLocaleString("en-US", { timeZone: zone, ...opt })
export const runZone: Engine = (input, o, id): Result => {
  const s = String(input).trim(),
    zone = String(o.zone) || Intl.DateTimeFormat().resolvedOptions().timeZone
  new Intl.DateTimeFormat("en", { timeZone: zone })
  let value: string, status: string
  if (id === "cron-helper") {
    const now = Number(o.time) || Date.now(),
      expr = CronExpressionParser.parse(s, {
        currentDate: new Date(now),
        tz: zone,
      }),
      description = cronstrue.toString(
        s.startsWith("@") ? expr.stringify() : s,
        { use24HourTimeFormat: true },
      )
    const times = Array.from({ length: 8 }, () =>
      expr.next().toDate().toISOString(),
    )
    value = JSON.stringify({ description, times })
    status = description
  } else {
    const stamp = ["unix-timestamp", "timestamp-converter"].includes(id)
    let d: Date,
      unit = String(o.unit)
    if (!s) d = new Date()
    else if (!stamp || s.includes("T"))
      d = /[zZ]$|[+-]\d\d:\d\d$/.test(s) ? new Date(s) : wallDate(s, zone)
    else {
      if (!/^-?\d+$/.test(s)) throw new Error("Enter a whole Unix timestamp.")
      const b = BigInt(s),
        n = s.replace("-", "").length
      if (unit === "Auto")
        unit = n <= 10 ? "s" : n <= 13 ? "ms" : n <= 16 ? "µs" : "ns"
      const ms =
        unit === "s"
          ? b * 1000n
          : unit === "ms"
            ? b
            : unit === "µs"
              ? b / 1000n
              : b / 1000000n
      d = new Date(Number(ms))
    }
    if (!Number.isFinite(+d))
      throw new Error("Timestamp is outside the supported date range.")
    const iso = d.toISOString(),
      views = [
        ...new Set([
          zone,
          ...String(o.zones)
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean),
        ]),
      ]
        .slice(0, 100)
        .map((z) => {
          const offset = tzOffset(z, d),
            minutes = Math.abs(offset),
            hour = +wallInput(d, z).slice(11, 13)
          return {
            zone: z,
            offset:
              "UTC" +
              (offset < 0 ? "−" : "+") +
              String(Math.floor(minutes / 60)).padStart(2, "0") +
              ":" +
              String(minutes % 60).padStart(2, "0"),
            time: fmt(d, z, { hour: "2-digit", minute: "2-digit" }),
            day: fmt(d, z, {
              weekday: "short",
              month: "short",
              day: "numeric",
            }),
            full: fmt(d, z, {
              year: "numeric",
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
              second: "2-digit",
              timeZoneName: "short",
            }),
            hours:
              hour >= 9 && hour < 18
                ? "Working hours"
                : hour >= 22 || hour < 6
                  ? "Night"
                  : "Off hours",
          }
        }),
      local = new TZDate(+d, zone),
      cards = {
        "Unix seconds": String(Math.floor(+d / 1000)),
        "Unix milliseconds": String(+d),
        "ISO 8601 (UTC)": iso,
        "Local time": fmt(d, zone, { dateStyle: "full", timeStyle: "long" }),
        "RFC 2822": d.toUTCString().replace("GMT", "+0000"),
        Relative:
          Math.abs(Date.now() - +d) < 1000
            ? "now"
            : formatDistanceToNow(d, { addSuffix: true }),
        "Day of year · ISO week":
          "Day " + getDayOfYear(local) + " · Week " + getISOWeek(local),
      }
    value = JSON.stringify({ iso, views, cards })
    status = stamp
      ? "Interpreted as " +
        ({
          s: "Unix seconds",
          ms: "milliseconds",
          µs: "microseconds",
          ns: "nanoseconds",
        }[unit] || "a date")
      : views.length + " zones"
  }
  return {
    value,
    mime: "application/json",
    filename: id + ".json",
    metrics: { status },
  }
}
