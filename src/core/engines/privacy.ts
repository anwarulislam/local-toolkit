import { wordlist } from "@scure/bip39/wordlists/english.js"
import { base64, base64urlnopad, hex } from "@scure/base"
import { runRandom } from "./random"
import { alphabets } from "./privacy-specs"
import type { Engine, Result, Options } from "../types"
const rng = (n: number) => {
  const a = new Uint32Array(1),
    max = 0x100000000 - (0x100000000 % n)
  do {
    crypto.getRandomValues(a)
  } while (a[0] >= max)
  return a[0] % n
}
const patterns: Record<string, RegExp> = {
  email: /[\w.%+-]+@[\w.-]+\.[a-z]{2,}/gi,
  url: /https?:\/\/[^\s<>"）)]+/gi,
  iban: /\b[A-Z]{2}\d{2}(?:[ -]?[A-Z\d]){11,30}\b/g,
  ssn: /\b\d{3}-\d{2}-\d{4}\b/g,
  card: /\b(?:\d[ -]?){12,18}\d\b/g,
  ip: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g,
  phone:
    /(?:\+?\d{1,3}[ .-]?)?(?:\(\d{2,4}\)|\d{2,4})[ .-]\d{3,4}[ .-]\d{3,4}\b/g,
}
const luhn = (s: string) => {
  let n = 0
  ;[...s.replace(/\D/g, "")].reverse().forEach((v, i) => {
    const x = +v * (i % 2 ? 2 : 1)
    n += x > 9 ? x - 9 : x
  })
  return !(n % 10)
}
export function redact(s: string, o: Options) {
  const found: { start: number; end: number; key: string }[] = [],
    take = (key: string, start: number, end: number) => {
      if (found.length >= 10000)
        throw new Error("Inspect up to 10,000 matches at once.")
      found.push({ key, start, end })
    }
  for (const [k, re] of Object.entries(patterns)) {
    if (!o[k]) continue
    for (const m of s.matchAll(re)) {
      if (
        (k === "card" && !luhn(m[0])) ||
        (k === "ip" && m[0].split(".").some((n) => +n > 255))
      )
        continue
      take(k, m.index, m.index + m[0].length)
    }
  }
  for (const w of String(o.words)
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean)) {
    const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    for (const m of s.matchAll(new RegExp(escaped, "gi")))
      take("custom", m.index, m.index + m[0].length)
  }
  found.sort((a, b) => a.start - b.start || b.end - a.end)
  let last = 0,
    out = ""
  const rows = [],
    counts: Record<string, number> = {}
  for (const r of found) {
    if (r.start < last) continue
    const v = s.slice(r.start, r.end)
    out +=
      s.slice(last, r.start) +
      (o.style === "[EMAIL]"
        ? "[" + r.key.toUpperCase() + "]"
        : o.style === "•••• 4242"
          ? "•••• " + v.slice(-4)
          : "█████")
    last = r.end
    counts[r.key] = (counts[r.key] || 0) + 1
    rows.push(r)
  }
  return { out: out + s.slice(last), rows, counts }
}
export const runPrivacy: Engine = async (input, o, id): Promise<Result> => {
  if (id === "text-redactor") {
    const r = redact(String(input), o)
    return {
      value: r.out,
      mime: "text/plain",
      filename: "redacted.txt",
      metrics: {
        matches: JSON.stringify(r.rows),
        counts: JSON.stringify(r.counts),
        status: r.rows.length + " items redacted",
      },
    }
  }
  if (id === "hash-generator") {
    const inputs = Array.isArray(input) ? input : [input],
      rows = []
    for (const v of inputs) {
      const bytes =
          v instanceof Blob
            ? await v.arrayBuffer()
            : new TextEncoder().encode(v),
        hashes: Record<string, string> = {}
      let sha = ""
      if (!o.hmac || o.secret)
        for (const name of ["SHA-256", "SHA-384", "SHA-512", "SHA-1"]) {
          const data = new Uint8Array(
              o.hmac
                ? await crypto.subtle.sign(
                    "HMAC",
                    await crypto.subtle.importKey(
                      "raw",
                      new TextEncoder().encode(String(o.secret)),
                      { name: "HMAC", hash: name },
                      false,
                      ["sign"],
                    ),
                    bytes,
                  )
                : await crypto.subtle.digest(name, bytes),
            ),
            h = hex.encode(data)
          if (name === "SHA-256") sha = h
          hashes[name] =
            o.format === "Base64"
              ? base64.encode(data)
              : o.upper
                ? h.toUpperCase()
                : h
        }
      rows.push({
        name:
          v instanceof File
            ? v.name
            : v instanceof Blob
              ? "file"
              : "Input text",
        size: bytes.byteLength,
        hashes,
        sha,
      })
    }
    return {
      value: JSON.stringify(rows, null, 2),
      mime: "application/json",
      filename: "hashes.json",
      metrics: {
        sums: rows
          .map((r) => r.sha + "  " + r.name.replace(/[\r\n]/g, "_"))
          .join("\n"),
        status:
          typeof input === "string"
            ? rows[0].size + " bytes (UTF-8) hashed with Web Crypto"
            : rows.length + " files hashed locally",
      },
    }
  }
  let bits = 0,
    encs = ""
  const values: string[] = []
  if (o.mode === "Passphrase") {
    for (let i = 0; i < Number(o.count); i++) {
      const ws = Array.from({ length: Number(o.words) }, () => {
        const w = wordlist[rng(wordlist.length)]
        return o.cap ? w[0].toUpperCase() + w.slice(1) : w
      })
      if (o.digit) ws[rng(ws.length)] += rng(10)
      values.push(ws.join(String(o.separator)))
    }
    bits =
      Number(o.words) * Math.log2(wordlist.length) +
      (o.digit ? Math.log2(Number(o.words) * 10) : 0)
  } else if (o.mode === "Secret key") {
    bits = Number(o.bits)
    for (let i = 0; i < Number(o.count); i++) {
      const bytes = crypto.getRandomValues(new Uint8Array(bits / 8))
      values.push(hex.encode(bytes))
      if (!i)
        encs = JSON.stringify({
          HEX: values[0],
          BASE64: base64.encode(bytes),
          BASE64URL: base64urlnopad.encode(bytes),
        })
    }
  } else {
    if (
      o.mode === "Password" &&
      (Number(o.length) < 6 || Number(o.length) > 128)
    )
      throw new Error("Choose a password length from 6 to 128.")
    const r = await runRandom(
      "",
      {
        ...o,
        alphabet:
          o.alphabet === "Custom" ? o.custom : alphabets[String(o.alphabet)],
      },
      o.mode === "Password" ? "password-generator" : "random-string",
    )
    values.push(...String(r.value).split("\n"))
    bits = Number(r.metrics?.["Entropy per value (bits)"] || 0)
  }
  return {
    value: values.join("\n"),
    mime: "text/plain",
    filename: "generated.txt",
    metrics: {
      bits: Math.floor(bits),
      encodings: encs,
      words: wordlist.length,
      status:
        "Generated with crypto.getRandomValues · " + Math.floor(bits) + " bits",
    },
  }
}
