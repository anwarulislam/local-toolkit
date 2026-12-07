import { type Field, type Spec } from "../types"
export const calendarIds = [
  "date-difference",
  "add-days",
  "working-days",
  "age-calculator",
  "week-number",
  "iso-8601-formatter",
  "relative-time",
  "countdown-timer",
  "duration-calculator",
  "time-calculator",
]
export type CalInput = {
  key: string
  label: string
  type: "date" | "datetime-local" | "text" | "textarea" | "number"
  hint?: string
  initial?: string
}
const f = (
  key: string,
  label: string,
  type: CalInput["type"] = "text",
  hint?: string,
  initial?: string,
): CalInput => ({ key, label, type, hint, initial })
const range = [f("from", "Start date", "date"), f("to", "End date", "date")],
  add = [
    f("from", "Date", "date"),
    f(
      "days",
      "Days to add",
      "number",
      "Use a negative number to go back in time.",
      "90",
    ),
  ]
export const calInputs: Record<string, CalInput[]> = {
  "date-difference": range,
  "add-days": add,
  "working-days": [
    f("from", "From", "date"),
    f("to", "To (inclusive)", "date"),
    f(
      "add",
      "Add working days to “From”",
      "number",
      "Negative to go back",
      "10",
    ),
    f(
      "holidays",
      "Holidays to skip (optional)",
      "textarea",
      "YYYY-MM-DD, separated by spaces or commas",
    ),
  ],
  "age-calculator": [
    f("birth", "Date of birth", "text", "YYYY-MM-DD", "1990-05-15"),
    f("asOf", "Age on (optional)", "text", "YYYY-MM-DD, leave empty for today"),
  ],
  "week-number": [
    f("date", "Date", "date"),
    f("year", "Year", "number"),
    f("week", "Week", "number", undefined, "1"),
  ],
  "iso-8601-formatter": [f("date", "Date and time (local)", "datetime-local")],
  "relative-time": [f("date", "Date and time", "datetime-local")],
  "countdown-timer": [
    f("event", "Event", "text", undefined, "New Year"),
    f("date", "Date and time", "datetime-local"),
  ],
  "duration-calculator": [
    f(
      "d1",
      "Duration 1",
      "text",
      "1h 30m · 90m · 1:30:00 · PT1H30M · 2d 4h",
      "1h 45m",
    ),
    f("d2", "Duration 2", "text", undefined, "2:20:00"),
    f("d3", "Duration 3"),
  ],
  "time-calculator": [
    f(
      "terms",
      "Signed durations",
      "textarea",
      undefined,
      JSON.stringify([
        { sign: 1, text: "1:45:00" },
        { sign: 1, text: "2h 20m" },
        { sign: -1, text: "35m" },
      ]),
    ),
  ],
}
export const calendarSpecs: Spec[] = calendarIds.map((id) => ({
  id,
  input: "none",
  accept: "",
  fields: [...calInputs[id], f("now", "Reference time (ISO 8601)")].map(
    (v): Field => ({
      key: v.key,
      label: v.label,
      type: "text",
      initial: v.initial || "",
    }),
  ),
}))
