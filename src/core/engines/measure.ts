import type { Options, Engine } from "../types"
import { standards } from "./measure-specs"
export const rounded = (n: number, d = 4) => +n.toFixed(d)
export function clampCss(
  min: number,
  max: number,
  from: number,
  to: number,
  root: number,
  d = 4,
) {
  if (to <= from || root <= 0 || max < min)
    throw new Error(
      "Choose increasing viewport widths and a maximum size at least as large as the minimum.",
    )
  const slope = (max - min) / (to - from),
    intercept = (min - slope * from) / root
  return `clamp(${rounded(min / root, d)}rem, ${rounded(intercept, d)}rem + ${rounded(slope * 100, d)}vw, ${rounded(max / root, d)}rem)`
}
export function tokens(o: Options) {
  const root = Number(o.root),
    base = Number(o.base),
    prefix = String(o.prefix)
  if (!/^[a-zA-Z_][\w-]*$/.test(prefix))
    throw new Error("Choose a valid CSS token prefix.")
  const steps =
    o.scale === "Tailwind"
      ? [
          0, 0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48,
          64,
        ]
      : Array.from({ length: Number(o.steps) }, (_, i) => i + 1)
  return steps.map((s) => {
    const px =
      o.scale === "Tailwind"
        ? s * 4
        : o.scale === "Geometric"
          ? Math.round(base * Number(o.ratio) ** (s - 1))
          : s * base
    return {
      name: "--" + prefix + "-" + String(s).replace(".", "_"),
      px,
      rem: rounded(px / root),
    }
  })
}
export function typeRows(o: Options) {
  const labels = [
      "xs",
      "sm",
      "base",
      "lg",
      "xl",
      "2xl",
      "3xl",
      "4xl",
      "5xl",
      "6xl",
    ],
    base = Number(o.base),
    r = parseFloat(String(o.ratio))
  return labels.slice(0, Number(o.steps) + 3).map((label, j) => {
    const i = j - 2,
      px = base * r ** i,
      rem = px / 16,
      leading = rounded(
        Math.max(1.05, Math.min(1.8, 1.6 - (px - base) / 100)),
        2,
      )
    return {
      label,
      px,
      rem,
      leading,
      css:
        i > 0 && o.fluid
          ? clampCss(base * (1 + (r - 1) * 0.25) ** i, px, 360, 1280, 16, 3)
          : rounded(rem, 3) + "rem",
    }
  })
}
function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a
}
export function simpleRatio(w: number, h: number) {
  let a = Math.round(w * 100),
    b = Math.round(h * 100)
  const g = gcd(a, b)
  a /= g
  b /= g
  return [a, b]
}
export function measure(
  id: string,
  o: Options,
): { value: string; rows: [string, string, string?][]; status: string } {
  const n = (k: string) => Number(o[k]),
    num = (x: number, d = 4) => String(rounded(x, d)),
    rows: [string, string, string?][] = []
  if (id === "type-scale") {
    const r = typeRows(o),
      value =
        ":root {\n" +
        r.map((v) => "  --text-" + v.label + ": " + v.css + ";").join("\n") +
        "\n\n" +
        r
          .map((v) => "  --leading-" + v.label + ": " + v.leading + ";")
          .join("\n") +
        "\n}"
    return {
      value,
      rows,
      status:
        "Base " +
        o.base +
        "px × " +
        parseFloat(String(o.ratio)) +
        " · " +
        r.length +
        " steps",
    }
  }
  if (id === "spacing-calculator") {
    const t = tokens(o),
      value =
        ":root {\n" +
        t
          .map(
            (v) => "  " + v.name + ": " + v.rem + "rem; /* " + v.px + "px */",
          )
          .join("\n") +
        "\n}"
    return {
      value,
      rows,
      status: t.length + " spacing tokens · root " + o.root + "px",
    }
  }
  if (id === "viewport-calculator") {
    const w = n("width"),
      h = n("height"),
      unit = {
        vw: w / 100,
        vh: h / 100,
        vmin: Math.min(w, h) / 100,
        vmax: Math.max(w, h) / 100,
        px: 1,
      }[String(o.unit)]!,
      px = n("value") * unit
    rows.push(
      ["Pixels", num(px) + "px"],
      ["vw", num((px / w) * 100) + "vw"],
      ["vh", num((px / h) * 100) + "vh"],
      ["rem (16px root)", num(px / 16) + "rem"],
    )
    return {
      value: rows.map((r) => r.join(": ")).join("\n"),
      rows,
      status: "Pixels: " + num(px) + "px",
    }
  }
  if (id === "resolution-calculator") {
    const w = n("width"),
      h = n("height"),
      ppi = Math.hypot(w, h) / n("diagonal"),
      d = n("dpi"),
      pair = (dpi: number, digits: number) =>
        num(w / dpi, digits) + " × " + num(h / dpi, digits) + " in",
      print = o.mode === "Print size",
      ratio = simpleRatio(w, h).join(":"),
      mp = num((w * h) / 1e6, 2)
    rows.push(
      print
        ? [
            "Print size",
            pair(d, 2),
            num((w / d) * 2.54, 1) + " × " + num((h / d) * 2.54, 1) + " cm",
          ]
        : [
            "Pixel density",
            num(ppi, 1) + " PPI",
            "Dot pitch " + num(25.4 / ppi, 2) + " mm",
          ],
      ["Megapixels", mp],
      ["Aspect ratio", ratio],
    )
    if (print)
      rows.push(
        ["Max at 300 DPI", pair(300, 1)],
        ["Max at 150 DPI", pair(150, 1)],
      )
    return {
      value: rows.map((r) => r.join(": ")).join("\n"),
      rows,
      status: mp + " MP · " + ratio,
    }
  }
  if (id === "aspect-ratio") {
    const [a, b] = simpleRatio(n("rw"), n("rh")),
      r = a / b,
      h = Math.round(n("width") / r),
      near = standards.reduce((k, v) => {
        const conv = (s: string) =>
          s
            .split(":")
            .map(Number)
            .reduce((a, b) => a / b)
        return Math.abs(conv(v) - r) < Math.abs(conv(k) - r) ? v : k
      })
    return {
      value: `aspect-ratio: ${a} / ${b};`,
      rows: [
        ["Simplified", a + ":" + b],
        ["Decimal", r.toFixed(4)],
        ["Closest standard", near],
      ],
      status:
        o.width + " × " + h + " = " + a + ":" + b + " (" + r.toFixed(4) + ")",
    }
  }
  const value = clampCss(n("min"), n("max"), n("from"), n("to"), n("root")),
    sample =
      n("min") +
      (n("max") - n("min")) *
        Math.max(
          0,
          Math.min(1, (n("preview") - n("from")) / (n("to") - n("from"))),
        )
  return {
    value,
    rows: [
      ["At " + o.from + "px", o.min + "px"],
      ["At " + o.to + "px", o.max + "px"],
      ["Preview viewport", o.preview + "px → " + num(sample, 1) + "px"],
    ],
    status: "font-size: " + value,
  }
}
export const runMeasure: Engine = (_, o, id) => {
  const r = measure(id, o),
    css = !["viewport-calculator", "resolution-calculator"].includes(id)
  return {
    value: r.value,
    mime: css ? "text/css" : "text/plain",
    filename: css ? "scale.css" : "measurements.txt",
    metrics: Object.fromEntries(r.rows.map(([k, v]) => [k, v])),
  }
}
