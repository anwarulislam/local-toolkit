import type { Reading } from "./worksheet"
import type { Options } from "../types"
export type Term = { sign: number; text: string }
export function durationSeconds(raw: string, minutes = true) {
  let s = raw.trim()
  if (!s) return 0
  const sign = s.startsWith("-") ? -1 : 1
  s = s.replace(/^[+-]/, "")
  if (/^\d+(\.\d+)?$/.test(s)) return sign * Number(s) * (minutes ? 60 : 1)
  if (/^\d+:\d{1,2}(:\d{1,2})?$/.test(s)) {
    const a = s.split(":").map(Number)
    if (a.slice(1).some((x) => x > 59))
      throw new Error("Minutes and seconds after a colon must be below 60.")
    return sign * a.reduce((s, n) => s * 60 + n, 0)
  }
  const iso =
    /^P(?:(\d+(?:\.\d+)?)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)?$/i.exec(
      s,
    )
  if (iso && iso.slice(1).some(Boolean))
    return (
      sign *
      iso
        .slice(1)
        .reduce(
          (sum, v, i) => sum + Number(v || 0) * [86400, 3600, 60, 1][i],
          0,
        )
    )
  const matches = [...s.matchAll(/(\d+(?:\.\d+)?)\s*([dhms])/gi)]
  if (
    matches.length &&
    s.replace(/(\d+(?:\.\d+)?)\s*([dhms])/gi, "").trim() === ""
  )
    return (
      sign *
      matches.reduce(
        (t, m) =>
          t +
          Number(m[1]) *
            ({ d: 86400, h: 3600, m: 60, s: 1 }[m[2].toLowerCase()] || 0),
        0,
      )
    )
  throw new Error("Use a duration such as 1h 30m, 1:30:00, or PT1H30M.")
}
export function parts(sec: number) {
  const s = Math.floor(Math.abs(sec))
  return [
    Math.floor(s / 86400),
    Math.floor(s / 3600) % 24,
    Math.floor(s / 60) % 60,
    s % 60,
  ]
}
export function compact(sec: number) {
  return (
    (sec < 0 ? "−" : "") +
    (parts(sec)
      .map((n, i) => (n ? n + ["d", "h", "m", "s"][i] : ""))
      .filter(Boolean)
      .join(" ") || "0s")
  )
}
export function durationRows(id: string, o: Options): Reading[] {
  const multi = id === "time-calculator"
  let total = 0
  if (multi) {
    const t: Term[] = JSON.parse(String(o.terms))
    if (!Array.isArray(t) || t.length > 200)
      throw new Error("Use up to 200 durations.")
    for (const term of t) {
      if (
        !term ||
        typeof term.text !== "string" ||
        ![1, -1].includes(term.sign)
      )
        throw new Error("Invalid signed duration.")
      total += term.sign * durationSeconds(term.text)
    }
  } else
    total = ["d1", "d2", "d3"].reduce(
      (sum, k) => sum + durationSeconds(String(o[k])),
      0,
    )
  if (!Number.isSafeInteger(Math.round(total)))
    throw new Error("The total is outside the supported range.")
  total = Math.round(total)
  const [d, h, m, s] = parts(total),
    neg = total < 0 ? "−" : "",
    hh = h + d * 24,
    clock =
      neg +
      hh +
      ":" +
      String(m).padStart(2, "0") +
      ":" +
      String(s).padStart(2, "0"),
    fmt = (n: number, dp: number) =>
      n.toLocaleString("en-US", { maximumFractionDigits: dp })
  return multi
    ? [
        ["Total", clock, "hours : minutes : seconds"],
        ["In hours", fmt(total / 3600, 4)],
        ["In minutes", fmt(total / 60, 4)],
        ["In seconds", fmt(total, 0)],
        ["In days", fmt(total / 86400, 4)],
      ]
    : [
        ["Total", compact(total)],
        [
          "ISO 8601",
          (total < 0 ? "-" : "") +
            "P" +
            (d ? d + "D" : "") +
            (h || m || s || !d
              ? "T" +
                (h ? h + "H" : "") +
                (m ? m + "M" : "") +
                (s || (!d && !h && !m) ? s + "S" : "")
              : ""),
        ],
        ["Clock", clock],
        ["Hours (decimal)", fmt(total / 3600, 2)],
        ["Minutes", fmt(total / 60, 2)],
      ]
}
