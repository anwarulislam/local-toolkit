import words from "number-to-words"
import Decimal from "decimal.js"
import { baseName } from "./number-lab-specs"
import type { Options } from "../types"
import type { Reading } from "./worksheet"
const alphabet = "0123456789abcdefghijklmnopqrstuvwxyz"
const romanPairs = Object.entries({
  M: 1000,
  CM: 900,
  D: 500,
  CD: 400,
  C: 100,
  XC: 90,
  L: 50,
  XL: 40,
  X: 10,
  IX: 9,
  V: 5,
  IV: 4,
  I: 1,
})
function roman(n: number) {
  let s = ""
  for (const [glyph, v] of romanPairs)
    while (n >= v) {
      s += glyph
      n -= v
    }
  return s
}
function toEnglish(n: number, british: boolean, ordinal = false) {
  let s = words.toWords(n).replaceAll(",", "")
  if (british) {
    s = s.replace(/\bhundred (?=[a-z])/g, (m, idx) =>
      /^(thousand|million|billion|trillion|quadrillion)\b/.test(
        s.slice(idx + m.length),
      )
        ? m
        : "hundred and ",
    )
    if (n >= 1000 && n % 1000 > 0 && n % 1000 < 100)
      s = s.replace(
        /((?:thousand|million|billion|trillion|quadrillion)) ([a-z-]+(?: [a-z-]+)?)$/,
        "$1 and $2",
      )
  }
  if (ordinal) {
    const match = s.match(/[a-z]+$/i)
    if (match) {
      const v = match[0],
        ord =
          (
            {
              one: "first",
              two: "second",
              three: "third",
              five: "fifth",
              eight: "eighth",
              nine: "ninth",
              twelve: "twelfth",
            } as Record<string, string>
          )[v] || (v.endsWith("y") ? v.slice(0, -1) + "ieth" : v + "th")
      s = s.slice(0, -v.length) + ord
    }
  }
  return s
}
const units: Record<string, string[]> = {
  USD: ["dollar", "dollars", "cent", "cents"],
  EUR: ["euro", "euros", "cent", "cents"],
  GBP: ["pound", "pounds", "penny", "pence"],
  INR: ["rupee", "rupees", "paisa", "paise"],
  AUD: ["dollar", "dollars", "cent", "cents"],
  JPY: ["yen", "yen", "sen", "sen"],
}
export function numeralRows(id: string, input: string, o: Options): Reading[] {
  const raw = input.trim()
  if (raw.length > 8192) throw new Error("Use at most 8,192 characters.")
  if (id === "number-base-converter") {
    const b = Number(o.base),
      t = Number(o.target),
      digits = raw.toLowerCase().replace(/^[+-]/, "")
    if (
      !digits ||
      [...digits].some(
        (c) => alphabet.indexOf(c) < 0 || alphabet.indexOf(c) >= b,
      )
    )
      throw new Error("Enter a valid base " + b + " integer.")
    let n = 0n
    for (const c of digits) n = n * BigInt(b) + BigInt(alphabet.indexOf(c))
    if (raw.startsWith("-")) n = -n
    return [
      ...[2, 8, 10, 16, 32, 36].map((x): Reading => [
        baseName(x),
        n.toString(x),
      ]),
      ["Custom base", n.toString(t)],
      [
        "Two’s complement",
        "int16: " +
          BigInt.asUintN(16, n).toString(2).padStart(16, "0") +
          " · int32: " +
          BigInt.asUintN(32, n).toString(2).padStart(32, "0"),
      ],
    ]
  }
  if (id === "roman-numerals") {
    if (/^\d+$/.test(raw)) {
      const n = Number(raw)
      if (n >= 1 && n <= 3999) return [["Roman numeral", roman(n)]]
    } else if (/^[MDCLXVI]+$/i.test(raw)) {
      const s = raw.toUpperCase()
      let rem = s,
        n = 0
      for (const [c, v] of romanPairs)
        while (rem.startsWith(c)) {
          n += v
          rem = rem.slice(c.length)
        }
      if (!rem && n <= 3999 && roman(n) === s) return [["Number", String(n)]]
    }
    throw new Error("Enter a number from 1 to 3999 or a valid Roman numeral.")
  }
  const m = /^([+-]?)(\d+)(?:\.(\d+))?$/.exec(raw.replaceAll(",", ""))
  if (!m || !Number.isSafeInteger(Number(m[2])))
    throw new Error(
      "Enter a decimal with a whole part below 9,007,199,254,740,992.",
    )
  const neg = m[1] === "-" ? "minus " : "",
    brit = !!o.british,
    n = Number(m[2]),
    frac = m[3] || ""
  if (o.mode === "Cheque / invoice") {
    const amount = new Decimal(m[2] + "." + (frac || 0)).toFixed(2),
      [whole, cents] = amount.split("."),
      unit = units[String(o.currency)],
      p = Number(whole),
      c = Number(cents),
      label = toEnglish(p, brit)
    const result =
      (neg ? "Minus " : "") +
      label[0].toUpperCase() +
      label.slice(1) +
      " " +
      unit[p === 1 ? 0 : 1] +
      " and " +
      cents +
      "/100 (" +
      toEnglish(c, brit) +
      " " +
      unit[c === 1 ? 2 : 3] +
      ")"
    return [["Amount in words", result]]
  }
  const rows: Reading[] = [
    [
      "In words",
      neg +
        toEnglish(n, brit) +
        (frac
          ? " point " + [...frac].map((c) => toEnglish(+c, false)).join(" ")
          : ""),
    ],
  ]
  if (!frac) rows.push(["Ordinal", neg + toEnglish(n, brit, true)])
  return rows
}
