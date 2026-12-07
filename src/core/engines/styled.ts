import type { Engine } from "../types"
import { alphabets, punctuation } from "./styled-alphabets"
const ascii = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"
const accents: Record<string, string> = {
  Strikethrough: "\u0336",
  Underline: "\u0332",
  "Double underline": "\u0333",
  Slashed: "\u0338",
}
const maps = new Map<string, Map<string, string>>(),
  reverse = new Map<string, string>()
for (const [name, alphabet] of Object.entries(alphabets)) {
  const m = new Map(Object.entries(punctuation[name] ?? {}))
  Array.from(alphabet).forEach((c, i) => m.set(ascii[i], c))
  for (const [a, b] of m)
    if (a !== b && !ascii.includes(b) && !reverse.has(b))
      reverse.set(b, name === "Small caps" ? a.toLowerCase() : a)
  maps.set(name, m)
}
export function styleText(input: string, style: string) {
  const chars = [...input],
    map = maps.get(style)
  if (style === "S p a c e d") return chars.join(" ")
  if (Object.hasOwn(accents, style))
    return chars.map((c) => (/\s/.test(c) ? c : c + accents[style])).join("")
  if (!map) throw new Error("Unknown text style.")
  if (style === "Upside down") chars.reverse()
  return chars.map((c) => map.get(c) ?? c).join("")
}
export function plainText(input: string) {
  return [...input.replace(/[\u0332\u0333\u0336\u0338]/g, "")]
    .map((c) => reverse.get(c) ?? c.normalize("NFKC"))
    .join("")
}
export const runStyled: Engine = (input, opts) => ({
  value:
    opts.mode === "Back to plain text"
      ? plainText(String(input))
      : styleText(String(input), String(opts.style)),
  mime: "text/plain",
  filename: "text.txt",
})
