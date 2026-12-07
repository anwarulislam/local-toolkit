import Fraction from "fraction.js"
import { describeNumbers, display } from "./descriptive-statistics"
import { statIds } from "./number-lab-specs"
import { numeralRows } from "./numerals"
import type { Engine, Options } from "../types"
import type { Reading } from "./worksheet"
function factors(n: number) {
  const f: number[] = []
  for (let k = 2; k * k <= n; k = k === 2 ? 3 : k + 2)
    while (n % k === 0) {
      f.push(k)
      n /= k
    }
  if (n > 1) f.push(n)
  return f
}
export function numberRows(id: string, src: string, o: Options): Reading[] {
  if (statIds.includes(id)) return describeNumbers(src).rows
  if (id === "prime-checker") {
    const n = Number(src)
    if (!src.trim() || !Number.isSafeInteger(n) || n > 1e12)
      throw new Error("Enter an integer no greater than one trillion.")
    if (n < 2) return [["Prime?", "No", "Primes start at 2"]]
    const fs = factors(n)
    let next = n + 1
    while (factors(next).length !== 1) next++
    return [
      ["Prime?", fs.length === 1 ? "Yes: prime" : "No: composite"],
      ["Prime factorization", fs.join(" × ")],
      ["Next prime", String(next)],
    ]
  }
  if (id === "fraction-calculator") {
    if (src.length > 120 || String(o.second).length > 120)
      throw new Error("Keep each fraction within 120 characters.")
    const a = new Fraction(src.trim()),
      b = new Fraction(String(o.second).trim()),
      r =
        o.operation === "+"
          ? a.add(b)
          : o.operation === "−"
            ? a.sub(b)
            : o.operation === "×"
              ? a.mul(b)
              : a.div(b)
    return [
      ["Result", r.toFraction()],
      ["Mixed number", r.toFraction(true)],
      ["Decimal", display(r.valueOf())],
    ]
  }
  return numeralRows(id, src, o)
}
export const runNumberLab: Engine = (input, o, id) => {
  const rows = numberRows(id, String(input), o)
  return {
    value: rows
      .map(([k, v, d]) => k + ": " + v + (d ? " (" + d + ")" : ""))
      .join("\n"),
    filename: id + ".txt",
    mime: "text/plain",
    metrics: Object.fromEntries(rows.map(([k, v]) => [k, v])),
  }
}
