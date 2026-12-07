import { select, numeric, type Spec, type Field } from "../types"
const text = (key: string, label: string, initial = ""): Field => ({
  type: "text",
  key,
  label,
  initial,
})
export const units = ["Auto", "s", "ms", "µs", "ns"],
  normalZones = [
    "UTC",
    "America/New_York",
    "Europe/London",
    "Asia/Kolkata",
    "Asia/Tokyo",
  ],
  stampZones = [
    "UTC",
    "America/Los_Angeles",
    "America/New_York",
    "Europe/London",
    "Europe/Berlin",
  ],
  schedules: Record<string, string> = {
    "*/5 * * * *": "Every 5 minutes",
    "0 * * * *": "Every hour",
    "0 9 * * 1-5": "Weekdays at 9:00",
    "30 2 * * 0": "Sundays at 2:30",
    "0 0 1 * *": "First of every month",
    "0 */6 * * *": "Every 6 hours",
    "15 14 1,15 * *": "1st & 15th at 14:15",
    "@daily": "Daily at midnight",
  }
export const zoneSpecs: Spec[] = [
  "timestamp-converter",
  "unix-timestamp",
  "timezone-converter",
  "world-clock",
  "cron-helper",
].map((id): Spec => ({
  id,
  input: "text",
  accept: "text/plain",
  example: id === "cron-helper" ? "0 9 * * 1-5" : "",
  fields: [
    text("zone", "Time zone"),
    ...(id === "cron-helper"
      ? [
          numeric(
            "time",
            "Starting Unix milliseconds",
            0,
            8640000000000000,
            1,
            0,
          ),
        ]
      : [
          text(
            "zones",
            "Time zones",
            (["timestamp-converter", "unix-timestamp"].includes(id)
              ? stampZones
              : normalZones
            ).join(","),
          ),
          select("unit", "Timestamp unit", units),
        ]),
  ],
}))
