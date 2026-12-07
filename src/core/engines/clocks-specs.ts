import { numeric, toggle, type Field, type Spec } from "../types"
export const clockIds = ["stopwatch", "timer", "pomodoro-timer"]
const elapsed: Field = {
    type: "text",
    key: "elapsed",
    label: "Elapsed milliseconds",
    initial: "0",
  },
  laps: Field = {
    type: "text",
    key: "laps",
    label: "Cumulative lap times (JSON milliseconds)",
    initial: "[]",
  }
export const clockSpecs: Spec[] = clockIds.map((id, i) => ({
  id,
  input: "none",
  accept: "",
  fields: [
    elapsed,
    ...(i === 0
      ? [laps]
      : i === 1
        ? [
            numeric("minutes", "Minutes", 0, 1440, 1, 5),
            numeric("seconds", "Seconds", 0, 59, 1, 0),
          ]
        : [
            numeric("focus", "Focus (min)", 1, 180, 1, 25),
            numeric("short", "Short break", 1, 60, 1, 5),
            numeric("long", "Long break", 1, 120, 1, 15),
          ]),
    ...(i ? [toggle("sound", "Play a sound when time is up", true)] : []),
  ],
}))
