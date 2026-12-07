import { base32, base32nopad } from "@scure/base"
import { decodeHTML } from "entities"
import { codecFamily } from "./codecs-specs"
import type { Engine, Options } from "../types"
const enc = new TextEncoder(),
  dec = new TextDecoder("utf-8", { fatal: true })
const morse = Object.fromEntries(
  Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,?!/'()-+:;=\"@&_").map(
    (c, i) => [
      c,
      ".- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --.. ----- .---- ..--- ...-- ....- ..... -.... --... ---.. ----. .-.-.- --..-- ..--.. -.-.-- -..-. .----. -.--. -.--.- -....- .-.-. ---... -.-.-. -...- .-..-. .--.-. .-... ..--.-".split(
        " ",
      )[i],
    ],
  ),
)
const plainMorse = Object.fromEntries(
  Object.entries(morse).map(([k, v]) => [v, k]),
)
const radices: Record<string, [number, number]> = {
  Hex: [16, 2],
  Binary: [2, 8],
  Octal: [8, 3],
  "Decimal bytes": [10, 0],
}
const separators: Record<string, string> = {
  Space: " ",
  None: "",
  Comma: ", ",
  Line: "\n",
}
function codepoint(s: string) {
  const n = parseInt(s, 16)
  if (n > 0x10ffff) throw new Error("Invalid Unicode code point.")
  return String.fromCodePoint(n)
}
export function transformBytes(s: string, o: Options) {
  const f = String(o.format),
    decode = o.direction === "Decode",
    sep = separators[String(o.separator)]
  if (!s) return ""
  if (Object.hasOwn(radices, f)) {
    const [base, width] = radices[f]
    if (!decode)
      return [...enc.encode(s)]
        .map((b) => {
          const t = b.toString(base).padStart(width, "0")
          return o.uppercase ? t.toUpperCase() : t
        })
        .join(sep)
    const clean = s.trim().replace(/0x/gi, f === "Hex" ? "" : "0x")
    const tokens = /[\s,]/.test(clean)
      ? clean.split(/[\s,]+/)
      : width
        ? (clean.match(new RegExp(".{1," + width + "}", "g")) ?? [])
        : [clean]
    return dec.decode(
      Uint8Array.from(tokens, (t) => {
        if (
          !(
            base === 2
              ? /^[01]+$/
              : base === 8
                ? /^[0-7]+$/
                : base === 16
                  ? /^[0-9a-f]+$/i
                  : /^\d+$/
          ).test(t) ||
          parseInt(t, base) > 255
        )
          throw new Error("Invalid " + f.toLowerCase() + " byte: " + t)
        return parseInt(t, base)
      }),
    )
  }
  if (f === "Unicode code points") {
    if (!decode)
      return [...s]
        .map(
          (c) =>
            "U+" +
            c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0"),
        )
        .join(sep)
    if (s.replace(/(?:U\+|0x)?[\da-f]{1,6}|[\s,]/gi, ""))
      throw new Error("Invalid Unicode code point.")
    return [...s.matchAll(/(?:U\+|0x)?([\da-f]{1,6})/gi)]
      .map((m) => codepoint(m[1]))
      .join("")
  }
  if (f === "Escaped (\\u)")
    return decode
      ? s.replace(/\\u(?:\{([\da-f]{1,6})\}|([\da-f]{4}))/gi, (_, a, b) =>
          codepoint(a || b),
        )
      : [...s]
          .map((c) => {
            const cp = c.codePointAt(0)!,
              hex = cp.toString(16).toUpperCase()
            return cp <= 127
              ? c
              : cp > 65535
                ? "\\u{" + hex + "}"
                : "\\u" + hex.padStart(4, "0")
          })
          .join("")
  if (f === "Base32") {
    if (!decode) return base32.encode(enc.encode(s))
    return dec.decode(
      base32nopad.decode(s.toUpperCase().replace(/\s/g, "").replace(/=+$/, "")),
    )
  }
  if (f === "ROT13")
    return s.replace(/[A-Za-z]/g, (c) =>
      String.fromCharCode(
        ((c.charCodeAt(0) - (c <= "Z" ? 65 : 97) + 13) % 26) +
          (c <= "Z" ? 65 : 97),
      ),
    )
  if (decode)
    return s
      .trim()
      .split(/\s*\/\s*/)
      .map((word) =>
        word
          .split(/\s+/)
          .map((code) => {
            const c = plainMorse[code]
            if (!c) throw new Error("Unknown Morse sequence: " + code)
            return c
          })
          .join(""),
      )
      .join(" ")
  return s
    .toUpperCase()
    .trim()
    .split(/\s+/)
    .map((w) =>
      [...w]
        .map((c) => morse[c])
        .filter(Boolean)
        .join(" "),
    )
    .filter(Boolean)
    .join(" / ")
}
export const runCodecs: Engine = (input, o, id) => {
  const s = String(input),
    family = codecFamily(id),
    decode = o.direction === "Decode"
  let value = ""
  if (family === "bytes") value = transformBytes(s, o)
  if (family === "html") {
    value = decode
      ? decodeHTML(s)
      : s.replace(
          /[&<>"']/g,
          (c) =>
            ({
              "&": "&amp;",
              "<": "&lt;",
              ">": "&gt;",
              '"': o.quotes ? "&quot;" : '"',
              "'": o.quotes ? "&#39;" : "'",
            })[c]!,
        )
    if (!decode && o.ascii)
      value = value.replace(
        /\P{ASCII}/gu,
        (c) => "&#x" + c.codePointAt(0)!.toString(16).toUpperCase() + ";",
      )
  }
  if (family === "url")
    value = decode
      ? decodeURIComponent(o.plus ? s.replace(/\+/g, " ") : s)
      : o.urlMode === "Full URL"
        ? encodeURI(s)
        : o.urlMode === "Form (+)"
          ? new URLSearchParams({ s }).toString().slice(2)
          : encodeURIComponent(s)
  if (family === "regex") {
    const escaped = s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    value =
      o.style === "Pattern"
        ? escaped
        : "new RegExp(" + JSON.stringify(escaped) + ")"
  }
  return { value, filename: "result.txt", mime: "text/plain" }
}
