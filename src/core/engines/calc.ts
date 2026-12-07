import Decimal from "decimal.js"
import { units } from "./calc-specs"
import type { Engine, Option, Result } from "../types"
const D = Decimal.clone({ precision: 36 })
function num(v: Option) {
  if (
    typeof v !== "string" ||
    v.length > 100 ||
    !/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[-+]?\d{1,3})?$/i.test(v.trim())
  )
    throw new Error("Enter a finite decimal number in each field.")
  return new D(v.trim())
}
function output(n: Decimal, unit = "", metrics?: Result["metrics"]): Result {
  if (!n.isFinite() || n.abs().gt("1e1000"))
    throw new Error("The result is undefined or too large.")
  return {
    value: n.toSignificantDigits(16).toString() + (unit ? " " + unit : ""),
    mime: "text/plain",
    filename: "result.txt",
    metrics,
  }
}
function l(hex: string) {
  const m = /^#?([a-f\d]{3}|[a-f\d]{6})$/i.exec(hex.trim())
  if (!m) throw new Error("Use a three- or six-digit HEX color.")
  const full =
    m[1].length === 3 ? Array.from(m[1], (x) => x + x).join("") : m[1]
  const [r, g, b] = [0, 2, 4]
    .map((i) => parseInt(full.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const runCalc: Engine = (_, o, id): Result => {
  if (Object.hasOwn(units, id)) {
    const t = units[id],
      from = String(o.from),
      to = String(o.to),
      v = num(o.value)
    if (id === "temperature-converter") {
      const c =
        from === "K"
          ? v.minus("273.15")
          : from === "°F"
            ? v.minus(32).times(5).div(9)
            : v
      if (c.lt("-273.15"))
        throw new Error("Temperature is below absolute zero.")
      return output(
        to === "K"
          ? c.plus("273.15")
          : to === "°F"
            ? c.times(9).div(5).plus(32)
            : c,
        to,
      )
    }
    return output(v.times(t[from]).div(t[to]), to)
  }
  if (id === "contrast-checker") {
    const a = l(String(o.foreground)),
      b = l(String(o.background)),
      ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
    return {
      value: ratio.toFixed(2) + ":1",
      mime: "text/plain",
      filename: "contrast.txt",
      metrics: {
        "AA normal text": ratio >= 4.5 ? "Pass" : "Fail",
        "AA large text": ratio >= 3 ? "Pass" : "Fail",
        "AAA normal text": ratio >= 7 ? "Pass" : "Fail",
      },
    }
  }
  if (id === "break-even-calculator") {
    const margin = num(o.price).minus(num(o.variable)),
      fixed = num(o.fixed)
    if (!margin.isPositive() || fixed.isNegative())
      throw new Error(
        "Use a positive contribution per unit and nonnegative fixed costs.",
      )
    return output(fixed.div(margin).ceil(), "units")
  }
  const a = num(o.a),
    b = num(o.b)
  switch (id) {
    case "profit-margin":
      return output(a.minus(b).div(a).times(100), "%")
    case "markup-calculator":
    case "roi-calculator":
      return output(a.minus(b).div(b).times(100), "%")
    case "commission-calculator":
    case "tip-calculator":
    case "percentage-calculator":
      return output(a.times(b).div(100))
    case "roas-calculator":
      return output(a.div(b), "×")
    case "conversion-rate":
    case "ctr-calculator":
      return output(a.div(b).times(100), "%")
    case "cpm-calculator":
      return output(a.times(1000).div(b))
    case "cpc-calculator":
    case "unit-price":
      return output(a.div(b))
    case "split-bill":
      if (!b.isInteger() || b.lte(0))
        throw new Error("People must be a positive whole number.")
      return output(a.div(b))
    case "percentage-change":
      return output(b.minus(a).div(a).times(100), "%")
    case "discount-calculator":
      return output(a.times(new D(1).minus(b.div(100))))
    case "vat-calculator":
      return output(a.times(new D(1).plus(b.div(100))))
    case "px-to-rem":
      return output(a.div(b), "rem")
    case "dpi-calculator":
      return output(a.div(b), "dpi")
    case "exponent-calculator":
      if (b.abs().gt(10000))
        throw new Error("Exponent exceeds the supported range.")
      return output(a.pow(b))
    case "logarithm-calculator":
      return output(a.log(b))
    case "modulo-calculator":
      return output(a.mod(b))
    default:
      throw new Error("Unknown calculation")
  }
}
