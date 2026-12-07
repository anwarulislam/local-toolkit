import type { Engine, Options } from "../types"
export type Reading = [label: string, value: string, detail?: string]
function ok(condition: boolean, message: string) {
  if (!condition) throw new Error(message)
}
function form(v: number, digits = 6, min = 0) {
  ok(Number.isFinite(v), "The result is outside the supported numeric range.")
  return v.toLocaleString("en-US", {
    maximumFractionDigits: digits,
    minimumFractionDigits: min,
  })
}
const money = (x: number) => form(x, 2, 2)
function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : Math.abs(a)
}
export function calculateSheet(id: string, o: Options): Reading[] {
  const s = (k: string) => String(o[k] ?? "").trim(),
    num = (k: string) => {
      const raw = s(k),
        v = Number(raw)
      ok(
        raw !== "" && Number.isFinite(v),
        "Enter a finite number for " + k + ".",
      )
      return v
    },
    pos = (k: string) => {
      const v = num(k)
      ok(v > 0, k + " must be greater than zero.")
      return v
    },
    nonneg = (k: string) => {
      const v = num(k)
      ok(v >= 0, k + " cannot be negative.")
      return v
    },
    list = (k: string) => {
      const parts = s(k)
          .split(/[\s,]+/)
          .filter(Boolean),
        values = parts.map(Number)
      ok(
        values.length > 0 && values.every(Number.isFinite),
        "Enter a list of numbers.",
      )
      return values
    },
    sum = (a: number[]) => a.reduce((s, v) => s + v, 0)
  switch (id) {
    case "simple-interest": {
      const p = nonneg("principal"),
        annual = (p * num("rate")) / 100,
        i = annual * nonneg("years")
      return [
        ["Total amount", money(p + i)],
        ["Interest", money(i)],
        ["Interest per year", money(annual)],
      ]
    }
    case "sip-calculator": {
      const p = nonneg("monthly"),
        m = nonneg("years") * 12,
        r = num("rate") / 1200,
        v = r ? (p * Math.expm1(m * Math.log1p(r)) * (1 + r)) / r : p * m
      return [
        ["Future value", money(v)],
        ["Total invested", money(p * m)],
        ["Estimated gains", money(v - p * m)],
      ]
    }
    case "inflation-calculator": {
      const p = nonneg("amount"),
        g = (1 + num("rate") / 100) ** nonneg("years")
      return [
        ["Future cost of the same things", money(p * g)],
        ["What today’s amount will buy", money(p / g), "in today’s money"],
        ["Total price increase", money((g - 1) * 100) + "%"],
      ]
    }
    case "cagr-calculator": {
      const a = pos("start"),
        b = nonneg("end"),
        r = (b / a) ** (1 / pos("years")) - 1
      return [
        ["Compound annual growth rate", money(100 * r) + "%"],
        [
          "Total growth",
          form((b / a - 1) * 100, 1, 1) + "%",
          money(Math.abs(b - a)) + (b >= a ? " gained" : " lost"),
        ],
        [
          "Doubling time",
          r > 0 ? form(Math.LN2 / Math.log1p(r), 1) + " years" : "—",
          "at this rate",
        ],
      ]
    }
    case "rule-of-72": {
      const r = pos("rate")
      return [
        ["Years to double (exact)", form(Math.LN2 / Math.log1p(r / 100))],
        ["Rule of 72 estimate", form(72 / r)],
      ]
    }
    case "savings-goal": {
      const a = nonneg("saved"),
        p = nonneg("monthly"),
        r = nonneg("rate") / 1200,
        g = nonneg("goal")
      ok(
        a >= g || p > 0 || a * r > 0,
        "The goal cannot be reached with these contributions.",
      )
      const m =
          a >= g
            ? 0
            : Math.ceil(
                r
                  ? Math.log1p(((g - a) * r) / (p + a * r)) / Math.log1p(r)
                  : (g - a) / p,
              ),
        balance = r
          ? a * Math.exp(m * Math.log1p(r)) +
            (p * Math.expm1(m * Math.log1p(r))) / r
          : a + p * m
      return [
        [
          "Time to reach your goal",
          Math.floor(m / 12) + "y " + (m % 12) + "m",
          m + " months",
        ],
        ["Balance at the end", money(balance)],
        ["Interest earned", money(balance - a - p * m)],
      ]
    }
    case "freelance-rate-calculator": {
      const tax = nonneg("tax"),
        off = nonneg("off")
      ok(
        tax < 100 && off < 52,
        "Tax must be below 100% and at least one working week is needed.",
      )
      const v = nonneg("income") / (1 - tax / 100) + nonneg("cost"),
        h = pos("hours") * (52 - off)
      return [
        ["Hourly rate", money(v / h)],
        ["Day rate (8 h)", money((v / h) * 8)],
        ["Revenue needed per year", money(v), form(h) + " billable hours"],
        ["Per month", money(v / 12)],
      ]
    }
    case "fuel-cost-calculator": {
      const metric = o.units === "km · L/100 km",
        q = metric
          ? (nonneg("distance") * pos("economy")) / 100
          : nonneg("distance") / pos("economy"),
        cost = q * nonneg("price")
      return [
        ["Trip cost", money(cost)],
        ["Fuel needed", money(q) + (metric ? " L" : " gal")],
        ["Per person", money(cost / pos("people"))],
        ["Return trip", money(cost * 2)],
      ]
    }
    case "electricity-cost-calculator": {
      const h = nonneg("hours")
      ok(h <= 24, "Hours per day cannot exceed 24.")
      const k = (nonneg("power") * h) / 1000,
        c = k * nonneg("price")
      return [
        ["Per day", money(c), money(k) + " kWh"],
        ["Per month (30 days)", money(30 * c), form(k * 30, 1, 1) + " kWh"],
        ["Per year", money(365 * c), form(k * 365, 0) + " kWh"],
      ]
    }
    case "revenue-calculator": {
      const d = nonneg("discount"),
        m = pos("months")
      ok(
        d <= 100 && Number.isInteger(m),
        "Enter a valid discount and a whole number of months.",
      )
      const a = nonneg("units") * nonneg("price") * (1 - d / 100),
        g = num("growth") / 100
      return [
        ["Revenue this period", money(a)],
        [
          "Total over " + m + " months",
          money(g ? (a * Math.expm1(m * Math.log1p(g))) / g : a * m),
        ],
        ["Final month revenue", money(a * (1 + g) ** (m - 1))],
      ]
    }
    case "salary-calculator": {
      const h = pos("hours"),
        w = pos("weeks"),
        v = nonneg("amount"),
        hourly = o.known === "Hourly rate",
        annual = hourly ? v * h * w : v
      return [
        [
          hourly ? "Annual salary" : "Hourly rate",
          money(hourly ? annual : annual / h / w),
        ],
        ["Monthly", money(annual / 12)],
        ["Weekly", money(annual / w)],
        ["Daily (5-day week)", money(annual / w / 5)],
      ]
    }
    case "average-calculator": {
      const a = list("values"),
        t = sum(a)
      return [
        ["Average (mean)", form(t / a.length)],
        ["Sum", form(t)],
        ["Count", String(a.length)],
      ]
    }
    case "weighted-average": {
      const a = list("values"),
        b = list("weights")
      ok(
        a.length === b.length && sum(b) !== 0,
        "Supply one weight per value, with a nonzero total weight.",
      )
      return [
        ["Weighted average", form(sum(a.map((v, i) => v * b[i])) / sum(b))],
        ["Total weight", form(sum(b))],
        ["Plain average", form(sum(a) / a.length)],
      ]
    }
    case "gcd-lcm": {
      const values = s("values")
        .split(/[\s,]+/)
        .filter(Boolean)
      ok(
        values.length >= 2 && values.every((v) => /^[+-]?\d+$/.test(v)),
        "Enter at least two whole numbers.",
      )
      const a = values.map((v) => {
          const n = BigInt(v)
          return n < 0n ? -n : n
        }),
        g = (x: bigint, y: bigint) => {
          while (y) [x, y] = [y, x % y]
          return x
        }
      return [
        ["Greatest common divisor", String(a.reduce(g))],
        [
          "Least common multiple",
          String(a.reduce((x, y) => (x && y ? (x / g(x, y)) * y : 0n))),
        ],
      ]
    }
    case "factorial-calculator": {
      const n = nonneg("n")
      ok(
        Number.isInteger(n) && n <= 10000,
        "Enter a whole number between 0 and 10,000.",
      )
      let v = 1n
      for (let i = 2; i <= n; i++) v *= BigInt(i)
      const t = v.toString(),
        digits = t.length
      return [
        [n + "!", t],
        ["Digits", form(digits)],
        [
          "Scientific",
          form(Number(t.slice(0, 12)) / 10 ** (Math.min(12, digits) - 1), 6) +
            " × 10^" +
            (digits - 1),
        ],
      ]
    }
    case "quadratic-solver": {
      const a = num("a"),
        b = num("b"),
        c = num("c"),
        d = b * b - 4 * a * c
      if (!a)
        return [
          [
            "Roots",
            b ? "x = " + form(-c / b) : c ? "No solution" : "All real numbers",
          ],
          ["Discriminant", "—"],
        ]
      const x = -b / (2 * a),
        dx = Math.sqrt(Math.abs(d)) / (2 * a)
      return [
        [
          "Roots",
          d < 0
            ? "x = " + form(x) + " ± " + form(Math.abs(dx)) + "i"
            : "x = " + form(x + dx) + (d ? ", " + form(x - dx) : ""),
        ],
        ["Discriminant", form(d)],
      ]
    }
    case "ratio-calculator":
    case "proportion-calculator": {
      const a = pos("a"),
        b = pos("b"),
        g = Number.isInteger(a) && Number.isInteger(b) ? gcd(a, b) : 1
      return [
        ["Simplified ratio", form(a / g) + " : " + form(b / g)],
        ["As a decimal", form(a / b), "1 : " + form(b / a)],
        !s("c") && s("d")
          ? ["Solved C", form((num("d") * a) / b)]
          : s("c") && !s("d")
            ? ["Solved D", form((num("c") * b) / a)]
            : [
                "Proportion",
                s("c") && s("d")
                  ? Math.abs(num("c") * b - num("d") * a) < 1e-9
                    ? "Equal"
                    : "Not equal"
                  : "—",
              ],
      ]
    }
    case "grid-calculator": {
      const v = num("size"),
        b = pos("base")
      return [
        [
          "Nearest on grid",
          form(Math.round(v / b) * b) + "px",
          form(Math.round(v / b)) + " × " + b + "px",
        ],
        ["Round down", form(Math.floor(v / b) * b) + "px"],
        ["Round up", form(Math.ceil(v / b) * b) + "px"],
        [
          "Scale",
          Array.from({ length: 10 }, (_, i) => form((i + 1) * b)).join(" · "),
        ],
      ]
    }
    case "golden-ratio": {
      const v = pos("size"),
        p = (1 + Math.sqrt(5)) / 2,
        a = v / p,
        b = v - a
      return [
        [
          "Larger part (a)",
          form(a, 2),
          form(a, 2) + " + " + form(b, 2) + " = " + form(v),
        ],
        ["Smaller part (b)", form(b, 2)],
        ["× φ", form(v * p, 2)],
        [
          "Type scale (÷/× φ)",
          [-2, -1, 0, 1, 2]
            .map((i) => String(Number((v * p ** i).toFixed(2))))
            .join(" · "),
        ],
      ]
    }
    case "pace-calculator": {
      const km = pos("distance"),
        parts = s("time").split(":")
      ok(
        parts.length >= 2 &&
          parts.length <= 3 &&
          parts.every((x, i) => /^\d+$/.test(x) && (!i || Number(x) < 60)),
        "Use mm:ss or h:mm:ss.",
      )
      const sec = parts.reduce((sum, v) => sum * 60 + Number(v), 0)
      ok(sec > 0, "Time must be positive.")
      const pace = sec / km,
        speed = 3600 / pace,
        clock = (s: number) => {
          const n = Math.round(s),
            h = Math.floor(n / 3600),
            m = Math.floor((n % 3600) / 60)
          return (
            (h ? h + ":" + String(m).padStart(2, "0") : m) +
            ":" +
            String(n % 60).padStart(2, "0")
          )
        },
        project = (k: number) => clock(sec * (k / km) ** 1.06)
      return [
        ["Pace", clock(pace) + " /km", clock(pace * 1.609344) + " /mile"],
        ["Speed", form(speed, 2) + " km/h", form(speed / 1.609344, 2) + " mph"],
        [
          "Projected 5K · 10K",
          project(5) + " · " + project(10),
          "Riegel formula",
        ],
        ["Half · full marathon", project(21.0975) + " · " + project(42.195)],
      ]
    }
    default:
      throw new Error("Unknown worksheet.")
  }
}
export const runWorksheet: Engine = (_, o, id) => {
  const rows = calculateSheet(id, o)
  return {
    value: rows
      .map(
        ([label, val, detail]) =>
          label + ": " + val + (detail ? " (" + detail + ")" : ""),
      )
      .join("\n"),
    metrics: Object.fromEntries(rows.map(([k, v]) => [k, v])),
    mime: "text/plain",
    filename: "calculation.txt",
  }
}
