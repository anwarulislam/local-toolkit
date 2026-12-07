import { select, toggle, type Spec } from "../types"
export const codecFormats = [
  "Hex",
  "Binary",
  "Octal",
  "Decimal bytes",
  "Unicode code points",
  "Escaped (\\u)",
  "Base32",
  "ROT13",
  "Morse code",
]
const routes = [
  "hex-encoder",
  "binary-converter",
  "octal-converter",
  "ascii-converter",
  "code-point-converter",
  "unicode-converter",
  "base32-encoder",
  "rot13",
  "morse-code",
  "hex-decoder",
  "url-encoder",
  "url-decoder",
  "html-entities",
  "html-decode",
  "regex-escape",
]
export const codecFamily = (id: string) =>
  id.startsWith("url-")
    ? "url"
    : id.startsWith("html-")
      ? "html"
      : id === "regex-escape"
        ? "regex"
        : "bytes"
export const codecsSpecs: Spec[] = routes.map((id, i) => {
  const decode = ["hex-decoder", "html-decode", "url-decoder"].includes(id),
    mode = select(
      "direction",
      "Direction",
      ["Encode", "Decode"],
      decode ? "Decode" : "Encode",
    ),
    family = codecFamily(id)
  const fields =
    family === "bytes"
      ? [
          select("format", "Format", codecFormats, codecFormats[i % 9]),
          mode,
          select("separator", "Separator", ["Space", "None", "Comma", "Line"]),
          toggle("uppercase", "Uppercase"),
        ]
      : family === "url"
        ? [
            mode,
            select("urlMode", "Encode as", [
              "Component",
              "Full URL",
              "Form (+)",
            ]),
            toggle("plus", "Treat + as space", true),
          ]
        : family === "html"
          ? [
              mode,
              toggle("quotes", "Escape quotes", true),
              toggle("ascii", "Encode non-ASCII as &#x…;"),
            ]
          : [select("style", "Output", ["Pattern", "new RegExp(…)"])]
  return {
    id,
    input: "text",
    accept: "text/*,.txt",
    fields,
    example:
      family === "bytes"
        ? decode
          ? "48 65 6c 6c 6f 20 e2 9c 93"
          : "Hello ✓ Local Toolkit"
        : family === "url"
          ? decode
            ? "https://example.com/search?q=caf%C3%A9%20%26%20cr%C3%A8me&lang=fr"
            : "café & crème / 100% local?"
          : family === "html"
            ? decode
              ? "&lt;p class=&quot;note&quot;&gt;Caf&eacute; &amp; cr&egrave;me&lt;/p&gt;"
              : '<p class="note">Café & crème</p>'
            : "Price: $9.99 (incl. tax) [promo] *today*",
  }
})
