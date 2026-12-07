import {
  mean,
  medianSorted,
  sampleVariance,
  variance,
  sum,
} from "simple-statistics"
import type { Reading } from "./worksheet"
export const display = (n: number, d = 6) =>
  Number.isFinite(n)
    ? n.toLocaleString("en-US", { maximumFractionDigits: d })
    : "—"
export function describeNumbers(text: string) {
  const fields = text
    .trim()
    .split(/[\s,;]+/)
    .filter(Boolean)
  if (!fields.length || fields.length > 100000)
    throw new Error("Enter between 1 and 100,000 numbers.")
  const v = fields.map(Number)
  if (v.some((n) => !Number.isFinite(n)))
    throw new Error("Enter numbers separated by commas, spaces or new lines.")
  v.sort((a, b) => a - b)
  const n = v.length,
    m = mean(v),
    med = medianSorted(v),
    pop = variance(v),
    samp = n === 1 ? NaN : sampleVariance(v),
    sd = Math.sqrt(pop),
    q = (p: number) => {
      const a = (n - 1) * p,
        i = Math.floor(a),
        f = a - i
      return v[i] * (1 - f) + v[Math.min(n - 1, i + 1)] * f
    },
    q1 = q(0.25),
    q3 = q(0.75),
    iq = q3 - q1,
    counts = new Map<number, number>()
  let maxCount = 0
  for (const u of v) {
    const c = 1 + (counts.get(u) ?? 0)
    counts.set(u, c)
    maxCount = Math.max(maxCount, c)
  }
  const modes = [...counts.keys()].filter((x) => counts.get(x) === maxCount),
    out = v.filter((x) => x < q1 - 1.5 * iq || x > q3 + 1.5 * iq),
    lo = v[0],
    hi = v[n - 1],
    bins = Array<number>(
      Math.min(24, Math.max(1, Math.ceil(Math.sqrt(n)))),
    ).fill(0)
  for (const u of v)
    bins[
      Math.min(
        bins.length - 1,
        Math.floor(((u - lo) / (hi - lo || 1)) * bins.length),
      )
    ]++
  const positive = lo > 0,
    geom = positive
      ? Math.exp(v.reduce((s, x) => s + Math.log(x) / n, 0))
      : NaN,
    harm = positive ? n / v.reduce((s, x) => s + 1 / x, 0) : NaN,
    skew = sd ? v.reduce((s, x) => s + ((x - m) / sd) ** 3 / n, 0) : 0
  const rows: Reading[] = [
    ["Mean", display(m)],
    ["Median", display(med)],
    [
      "Mode",
      maxCount < 2 ? "No repeats" : modes.map((x) => display(x)).join(", "),
    ],
    ["Count · Sum", n + " · " + display(sum(v))],
    [
      "Min · Max",
      display(lo) + " · " + display(hi),
      "Range " + display(hi - lo),
    ],
    [
      "Standard deviation",
      display(Math.sqrt(samp)),
      "Population " + display(sd),
    ],
    ["Variance", display(samp), "Population " + display(pop)],
    ["Quartiles", display(q1) + " · " + display(q3), "IQR " + display(iq)],
    [
      "Percentiles",
      "P10 " + display(q(0.1)) + " · P90 " + display(q(0.9)),
      "P95 " + display(q(0.95)) + " · P99 " + display(q(0.99)),
    ],
    [
      "Outliers (1.5 × IQR)",
      out.length ? out.map((x) => display(x)).join(", ") : "None",
    ],
    [
      "Geometric · Harmonic mean",
      positive ? display(geom) + " · " + display(harm) : "- · -",
      positive ? undefined : "Need all values > 0",
    ],
    [
      "Skewness · CV",
      display(skew, 3) +
        " · " +
        (m ? display((sd / Math.abs(m)) * 100, 1) + "%" : "—"),
    ],
  ]
  return {
    rows,
    bins,
    lo,
    hi,
    status:
      n + " values · mean " + display(m, 4) + " · median " + display(med, 4),
  }
}
