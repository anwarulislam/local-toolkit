import type { Engine } from "../types"
import { statuses, headers, mimeTypes } from "./reference-data"
const names =
    "NUL SOH STX ETX EOT ENQ ACK BEL BS HT LF VT FF CR SO SI DLE DC1 DC2 DC3 DC4 NAK SYN ETB CAN EM SUB ESC FS GS RS US".split(
      " ",
    ),
  labels =
    "Null|Start of heading|Start of text|End of text|End of transmission|Enquiry|Acknowledgement|Bell|Backspace|Horizontal tab|Line feed|Vertical tab|Form feed|Carriage return|Shift out|Shift in|Data link escape|Device control one|Device control two|Device control three|Device control four|Negative acknowledgement|Synchronous idle|End of transmission block|Cancel|End of medium|Substitute|Escape|File separator|Group separator|Record separator|Unit separator".split(
      "|",
    ),
  hex = (n: number, pad: number) =>
    n.toString(16).toUpperCase().padStart(pad, "0")
export const ascii = Array.from({ length: 128 }, (_, n) => {
  const c = String.fromCharCode(n),
    category =
      n < 32 || n === 127
        ? "Control"
        : /[a-z]/i.test(c)
          ? "Letters"
          : /\d/.test(c)
            ? "Digits"
            : "Symbols"
  return [
    names[n] || (n === 32 ? "SP" : n === 127 ? "DEL" : c),
    String(n),
    "0x" + hex(n, 2),
    category,
    labels[n] ||
      (n === 32
        ? "Space"
        : n === 127
          ? "Delete"
          : category === "Letters"
            ? (n <= 90 ? "Uppercase " : "Lowercase ") + c
            : category === "Digits"
              ? "Digit " + c
              : "Symbol " + c),
    n.toString(2).padStart(8, "0"),
    n.toString(8),
  ]
})
export const runReference: Engine = async (input, o, id) => {
  let rows: string[][] = [],
    status = "",
    fileInfo = ""
  const q = String(id === "mime-lookup" ? o.query : input)
      .trim()
      .toLowerCase(),
    match = (r: string[]) => !q || r.some((v) => v.toLowerCase().includes(q))
  if (id === "unicode-inspector") {
    const s = String(input),
      enc = new TextEncoder()
    for (const c of s) {
      if (rows.length >= 50000)
        throw new Error("Inspect up to 50,000 characters at a time.")
      const n = c.codePointAt(0)!
      rows.push([
        c === " " ? "␠" : c === "\n" ? "↵" : c === "\t" ? "⇥" : c,
        "U+" + hex(n, 4),
        String(n),
        Array.from(enc.encode(c), (v) => hex(v, 2)).join(" "),
        Array.from({ length: c.length }, (_, i) =>
          hex(c.charCodeAt(i), 4),
        ).join(" "),
        "&#" + n + ";",
        /\s/u.test(c)
          ? "Whitespace"
          : /\p{L}/u.test(c)
            ? "Letter"
            : /\p{N}/u.test(c)
              ? "Number"
              : /\p{P}/u.test(c)
                ? "Punctuation"
                : /\p{M}/u.test(c)
                  ? "Mark"
                  : /\p{S}/u.test(c)
                    ? "Symbol"
                    : "Control",
      ])
    }
    status =
      rows.length + " characters · " + enc.encode(s).length + " UTF-8 bytes"
  } else if (id === "mime-lookup") {
    rows = mimeTypes.filter(match)
    status = rows.length + " of " + mimeTypes.length + " types"
    if (input instanceof Blob) {
      const f =
          input instanceof File
            ? input
            : new File([input], "file", { type: input.type }),
        { recognizeFiles } = await import("../recognize"),
        [detected] = await recognizeFiles([f])
      fileInfo = JSON.stringify({
        name: f.name,
        declared: f.type || "Unknown",
        contents: detected.extension ? detected.type : "Unknown",
        extension: detected.extension || "",
      })
    }
  } else {
    const statusPage = id === "http-status",
      table = statusPage ? statuses : id === "ascii-table" ? ascii : headers
    rows = table.filter(
      (r) =>
        (o.filter === "All" ||
          o.filter ===
            (statusPage
              ? r[0][0] + "xx"
              : id === "ascii-table"
                ? r[3]
                : r[1])) &&
        match(r),
    )
    status = statusPage
      ? rows.length + " status codes"
      : rows.length + " of " + table.length + " entries"
  }
  return {
    value: JSON.stringify(rows),
    mime: "application/json",
    filename: id + ".json",
    metrics: { status, file: fileInfo },
  }
}
