import { customAlphabet } from "nanoid"
import { v7 } from "uuid"
import type { Engine, Result } from "../types"
const lower = "abcdefghijklmnopqrstuvwxyz",
  digits = "0123456789",
  symbols = "!@#$%^&*()-_=+[]{}:,.?"
export function passwordEntropy(groups: string[], length: number) {
  let valid = 0n
  const total = groups.join("").length
  for (let mask = 0; mask < 1 << groups.length; mask++) {
    let size = total,
      sign = 1n
    groups.forEach((g, i) => {
      if (mask & (1 << i)) {
        size -= g.length
        sign = -sign
      }
    })
    valid += sign * BigInt(size) ** BigInt(length)
  }
  // Use only the leading bits when converting large integer counts to floating point.
  const shift = Math.max(0, valid.toString(2).length - 52)
  return Math.log2(Number(valid >> BigInt(shift))) + shift
}
export const runRandom: Engine = (_, o, id): Result => {
  let generate: () => string
  let entropy: number | undefined
  const length = Number(o.length)
  if (id === "uuid-generator") {
    generate = () => {
      let s = o.version === "v7" ? v7() : crypto.randomUUID()
      if (o.upper) s = s.toUpperCase()
      if (!o.hyphens) s = s.replaceAll("-", "")
      return o.braces ? "{" + s + "}" : s
    }
  } else if (id === "secret-generator" || id === "random-base64") {
    entropy = Number(o.bits)
    generate = () => {
      const bytes = crypto.getRandomValues(new Uint8Array(Number(o.bits) / 8))
      if (o.encoding === "Hex")
        return [...bytes].map((x) => x.toString(16).padStart(2, "0")).join("")
      const encoded = btoa(String.fromCharCode(...bytes))
      return o.encoding === "Base64"
        ? encoded
        : encoded.replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "")
    }
  } else if (id === "password-generator") {
    const classes = [
      o.lower ? lower : "",
      o.upper ? lower.toUpperCase() : "",
      o.digits ? digits : "",
      o.symbols ? symbols : "",
    ]
      .filter(Boolean)
      .map((s) => (o.avoid ? s.replace(/[Il1O0]/g, "") : s))
    if (!classes.length) throw new Error("Enable at least one character class.")
    const draw = customAlphabet(classes.join(""), length)
    entropy = passwordEntropy(classes, length)
    generate = () => {
      for (;;) {
        const s = draw()
        if (classes.every((c) => [...s].some((v) => c.includes(v)))) return s
      }
    }
  } else {
    const alphabet =
      id === "pin-generator"
        ? digits
        : id === "random-hex"
          ? digits + "abcdef"
          : [...new Set(String(o.alphabet))].join("")
    if (alphabet.length < 2 || /[^!-~]/.test(alphabet))
      throw new Error(
        "Use at least two distinct printable ASCII characters without spaces.",
      )
    generate = customAlphabet(alphabet, length)
    entropy = length * Math.log2(alphabet.length)
  }
  return {
    value: Array.from({ length: Number(o.count) }, () => generate()).join("\n"),
    mime: "text/plain",
    filename: id + ".txt",
    metrics:
      entropy === undefined
        ? { Count: Number(o.count) }
        : {
            Count: Number(o.count),
            "Entropy per value (bits)": Math.floor(entropy),
          },
  }
}
