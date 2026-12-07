import type { Options, Engine } from "../types"
export function clockLabel(ms: number, fine = false) {
  const n = fine ? Math.floor(ms / 10) : Math.ceil(ms / 1000),
    sec = fine ? Math.floor(n / 100) : n,
    minutes = Math.floor(sec / 60),
    hours = Math.floor(minutes / 60),
    pad = (n: number) => String(n).padStart(2, "0")
  return (
    (hours ? hours + ":" + pad(minutes % 60) : pad(minutes)) +
    ":" +
    pad(sec % 60) +
    (fine ? "." + pad(n % 100) : "")
  )
}
export function clockView(id: string, o: Options, ms: number) {
  if (!Number.isFinite(ms) || ms < 0 || ms > Number.MAX_SAFE_INTEGER)
    throw new Error(
      "Elapsed time must be a nonnegative number of milliseconds.",
    )
  if (id === "stopwatch")
    return {
      label: clockLabel(ms, true),
      phase: "Stopwatch",
      round: 0,
      done: false,
      index: 0,
    }
  if (id === "timer") {
    const total = (Number(o.minutes) * 60 + Number(o.seconds)) * 1000
    return {
      label: clockLabel(Math.max(0, total - ms)),
      phase: "Timer",
      round: 0,
      done: ms >= total && ms > 0,
      index: Number(ms >= total && ms > 0),
    }
  }
  const phases = Array.from(
      { length: 8 },
      (_, i) =>
        Number(o[i % 2 === 0 ? "focus" : i === 7 ? "long" : "short"]) * 60000,
    ),
    cycle = phases.reduce((a, n) => a + n, 0)
  let rem = ms % cycle,
    index = 0
  while (index < 7 && rem >= phases[index]) rem -= phases[index++]
  const cycles = Math.floor(ms / cycle)
  return {
    label: clockLabel(phases[index] - rem),
    phase:
      index % 2 === 0 ? "Focus" : index === 7 ? "Long break" : "Short break",
    round: cycles * 4 + 1 + Math.floor(index / 2),
    done: false,
    index: cycles * 8 + index,
  }
}
export function splitLaps(times: number[], elapsed: number) {
  if (
    !Array.isArray(times) ||
    times.length > 10000 ||
    times.some(
      (v, i) =>
        !Number.isFinite(v) ||
        v < 0 ||
        v > elapsed ||
        (i > 0 && v < times[i - 1]),
    )
  )
    throw new Error(
      "Laps must be ordered elapsed times within the stopwatch reading.",
    )
  return times.map((n, i) => ({
    lap: i + 1,
    split: clockLabel(n - (times[i - 1] || 0), true),
    total: clockLabel(n, true),
  }))
}
export const runClocks: Engine = (_, o, id) => {
  const ms = Number(o.elapsed),
    v = clockView(id, o, ms),
    laps = id === "stopwatch" ? splitLaps(JSON.parse(String(o.laps)), ms) : []
  return {
    value:
      v.label +
      laps
        .map((l) => "\nLap " + l.lap + "\t" + l.split + " / " + l.total)
        .join(""),
    filename: id + ".txt",
    mime: "text/plain",
    metrics: {
      Phase: v.phase,
      Round: v.round,
      Laps: laps.length,
      Display: v.label,
    },
  }
}
