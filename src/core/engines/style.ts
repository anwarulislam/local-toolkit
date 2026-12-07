import type { Options, Engine } from "../types"
export function channels(s: string) {
  if (!/^#[a-f\d]{6}$/i.test(s)) throw new Error("Enter a six-digit hex color.")
  return [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16))
}
const rgba = (s: string, a: number) =>
    "rgba(" + channels(s).join(", ") + ", " + +(a / 100).toFixed(3) + ")",
  mix = (s: string, v: number) =>
    "#" +
    channels(s)
      .map((c) =>
        Math.max(
          0,
          Math.min(255, Math.round(v < 0 ? c * (1 + v) : c + (255 - c) * v)),
        )
          .toString(16)
          .padStart(2, "0"),
      )
      .join(""),
  rule = (selector: string, lines: string[]) =>
    selector + " {\n" + lines.map((l) => "  " + l + ";").join("\n") + "\n}"
export function blobRadius(seed: number, randomness: number) {
  let x = seed
  const [a, b, c, d] = Array.from({ length: 4 }, () => {
    x = (Math.imul(1664525, x) + 1013904223) >>> 0
    return Math.round(50 + (x / 4294967296 - 0.5) * (20 + 0.6 * randomness))
  })
  return (
    [a, 100 - a, b, 100 - b].join("% ") +
    "% / " +
    [c, d, 100 - d, 100 - c].join("% ") +
    "%"
  )
}
export function styleCode(id: string, o: Options) {
  for (const [k, v] of Object.entries(o))
    if (k.endsWith("Color")) channels(String(v))
  const n = (k: string) => Number(o[k]),
    s = (k: string) => String(o[k]),
    px = (k: string) => o[k] + "px"
  if (id === "text-shadow-generator") {
    const count = n("layers"),
      shadow = Array.from({ length: count }, (_, i) =>
        [
          Math.round((n("x") * (i + 1)) / count) + "px",
          Math.round((n("y") * (i + 1)) / count) + "px",
          px("blur"),
          rgba(s("shadowColor"), n("alpha")),
        ].join(" "),
      ).join(", ")
    return "color: " + o.textColor + ";\ntext-shadow: " + shadow + ";"
  }
  if (id === "glassmorphism-generator") {
    const filter = "blur(" + px("blur") + ") saturate(" + o.saturation + "%)"
    return (
      [
        "background: " + rgba(s("tintColor"), n("alpha")),
        "backdrop-filter: " + filter,
        "-webkit-backdrop-filter: " + filter,
        "border: 1px solid " + rgba("#ffffff", n("borderAlpha")),
        "border-radius: " + px("radius"),
        "box-shadow: 0 8px 32px rgba(0, 0, 0, 0.18)",
      ].join(";\n") + ";"
    )
  }
  if (id === "neumorphism-generator") {
    const surface = s("surfaceColor"),
      k = n("intensity") / 100,
      d = n("distance"),
      sh = s("shape"),
      st = sh === "Pressed" ? "inset " : "",
      dark = mix(surface, -k * 1.4),
      light = mix(surface, k * 2.2),
      low = mix(surface, -k * 0.4),
      high = mix(surface, k * 0.4),
      bg =
        sh === "Flat" || sh === "Pressed"
          ? surface
          : "linear-gradient(145deg, " +
            (sh === "Concave" ? [low, high] : [high, low]).join(", ") +
            ")"
    return (
      [
        "border-radius: " + px("radius"),
        "background: " + bg,
        "box-shadow: " +
          st +
          d +
          "px " +
          d +
          "px " +
          px("blur") +
          " " +
          dark +
          ", " +
          st +
          -d +
          "px " +
          -d +
          "px " +
          px("blur") +
          " " +
          light,
      ].join(";\n") + ";"
    )
  }
  if (id === "css-blob-generator")
    return (
      "border-radius: " +
      blobRadius(n("seed"), n("randomness")) +
      ";\nbackground: " +
      o.fillColor +
      ";" +
      (o.outline ? "\nborder: 2px solid #111;" : "")
    )
  if (id === "css-noise-generator")
    return `background-color: ${o.baseColor};\nbackground-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='${n("grain") / 100}' numOctaves='${o.detail}' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${n("strength") / 100} 0'/%3E%3C/filter%3E%3Crect width='100%' height='100%' filter='url(%23n)'/%3E%3C/svg%3E");`
  if (id === "neo-brutalism-generator") {
    const off = n("offset"),
      ink = s("inkColor"),
      shadow = (d: number) => "box-shadow: " + d + "px " + d + "px 0 " + ink
    const base = [
      "background: " + o.bgColor,
      "border: " + px("border") + " solid " + ink,
      "border-radius: " + px("radius"),
      shadow(off),
    ]
    if (!o.tactile) return rule(".card", base)
    return [
      rule(".card", [
        ...base,
        "transition: transform 120ms ease, box-shadow 120ms ease",
      ]),
      rule(".card:hover", [
        "transform: translate(-2px, -2px)",
        shadow(off + 2),
      ]),
      rule(".card:active", [
        "transform: translate(3px, 3px)",
        shadow(Math.max(0, off - 4)),
      ]),
    ].join("\n")
  }
  const bg = s("bgColor"),
    fg = s("textColor"),
    outline = o.style === "Outline",
    neo = o.style === "Neo-brutal",
    lines = [
      "background: " + (outline ? "transparent" : bg),
      "color: " + (outline ? bg : fg),
      "border: " +
        (outline ? "2px solid " + bg : neo ? "2px solid #111111" : "0"),
    ]
  if (neo) lines.push("box-shadow: 4px 4px 0 #111111")
  if (o.style === "Soft shadow")
    lines.push("box-shadow: 0 6px 18px " + rgba(bg, 45))
  return [
    rule(".button", [
      ...lines,
      "padding: " + px("y") + " " + px("x"),
      "border-radius: " + px("radius"),
      "font-size: " + px("font"),
      "font-weight: " + o.weight,
      "cursor: pointer",
      "transition: transform 120ms ease, box-shadow 120ms ease, background 120ms ease",
    ]),
    rule(
      ".button:hover",
      neo
        ? ["transform: translate(-2px, -2px)", "box-shadow: 6px 6px 0 #111111"]
        : outline
          ? ["background: " + bg, "color: " + fg]
          : ["background: " + mix(bg, -0.12)],
    ),
    rule(
      ".button:active",
      neo
        ? ["transform: translate(2px, 2px)", "box-shadow: 1px 1px 0 #111111"]
        : ["transform: translateY(1px)"],
    ),
  ].join("\n")
}
export const runStyle: Engine = (_, o, id) => {
  const value = styleCode(id, o)
  return {
    value,
    mime: "text/css",
    filename: "style.css",
    metrics: { Lines: value.split("\n").length },
  }
}
