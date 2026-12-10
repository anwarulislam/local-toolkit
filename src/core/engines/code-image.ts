import hljs from "highlight.js/lib/common"
import { parseDocument } from "htmlparser2"
import { isTag, isText, type AnyNode } from "domhandler"
import { checkSize } from "./photo-geometry"
import { languages, backdrops } from "./code-image-specs"
import type { Engine } from "../types"
export const runCodeImage: Engine = async (input, o) => {
  const source = (
    typeof input === "string" ? input : await (input as Blob).text()
  )
    .replace(/\r\n?/g, "\n")
    .replace(/\t/g, "    ")
  if (!source.trim() || source.length > 60000)
    throw new Error("Enter between 1 and 60,000 characters of code.")
  const language =
    o.language === "Java / C#" &&
    /\b(using System|namespace|Console\.Write)/.test(source)
      ? "csharp"
      : languages[String(o.language)]
  const highlighted = language
    ? hljs.highlight(source, { language })
    : hljs.highlightAuto(source, Object.values(languages))
  const palette: Record<string, string[]> = {
    Ink: ["#202126", "#ececf1", "#ff998a", "#b2df96", "#a6b2ff", "#999ba4"],
    Paper: ["#faf9f7", "#292626", "#9230a0", "#326327", "#205d91", "#74706e"],
    Midnight: [
      "#0f172a",
      "#e2e8f0",
      "#c4b5fd",
      "#6ee7b7",
      "#7dd3fc",
      "#94a3b8",
    ],
    Solar: ["#073642", "#eee8d5", "#cb4b16", "#b6c54c", "#54c0e3", "#93a1a1"],
  }
  const [surface, ink, keyword, str, symbol, muted] = palette[String(o.theme)]
  const lines: { text: string; color: string }[][] = [[]]
  function visit(nodes: AnyNode[], color: string) {
    for (const node of nodes) {
      if (isText(node)) {
        node.data.split("\n").forEach((text, i) => {
          if (i) lines.push([])
          if (text) lines.at(-1)!.push({ text, color })
        })
      } else if (isTag(node)) {
        const cls = node.attribs.class || ""
        visit(
          node.children,
          /comment|quote/.test(cls)
            ? muted
            : /string|regexp|attr/.test(cls)
              ? str
              : /keyword|literal|number|meta/.test(cls)
                ? keyword
                : /title|built_in|type|name/.test(cls)
                  ? symbol
                  : color,
        )
      }
    }
  }
  visit(parseDocument(highlighted.value).children, ink)
  const font = Number(o.font),
    padding = Number(o.padding),
    scale = Number(o.scale),
    lineHeight = Math.ceil(font * 1.55),
    fontCss = font + "px monospace",
    measure = new OffscreenCanvas(1, 1).getContext("2d")!
  measure.font = fontCss
  const gutter = o.numbers
    ? Math.ceil(measure.measureText(String(lines.length)).width) + 20
    : 0
  const width = Math.ceil(
      Math.max(
        250,
        measure.measureText(String(o.title)).width + 135,
        ...lines.map(
          (line) =>
            line.reduce((n, t) => n + measure.measureText(t.text).width, 0) +
            gutter +
            48,
        ),
      ),
    ),
    height = 72 + lines.length * lineHeight
  const w = (width + 2 * padding) * scale,
    h = (height + 2 * padding) * scale
  checkSize(w, h)
  const canvas = new OffscreenCanvas(w, h),
    ctx = canvas.getContext("2d")!
  ctx.scale(scale, scale)
  const stops = backdrops[String(o.backdrop)]
  if (stops.length) {
    const gradient = ctx.createLinearGradient(0, 0, w / scale, h / scale)
    stops.forEach((s, i) => gradient.addColorStop(i, s))
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, w / scale, h / scale)
  }
  ctx.translate(padding, padding)
  ctx.fillStyle = surface
  ctx.beginPath()
  ctx.roundRect(0, 0, width, height, 12)
  ctx.fill()
  if (o.controls) {
    ;["#ff625a", "#ffbd2e", "#29c940"].forEach((color, i) => {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(20 + i * 17, 20, 5, 0, Math.PI * 2)
      ctx.fill()
    })
  }
  ctx.fillStyle = muted
  ctx.font = "13px sans-serif"
  ctx.textAlign = "center"
  ctx.fillText(String(o.title), width / 2, 25)
  ctx.font = fontCss
  lines.forEach((line, i) => {
    let x = 24 + gutter
    const y = 52 + font + i * lineHeight
    if (o.numbers) {
      ctx.textAlign = "right"
      ctx.fillStyle = muted
      ctx.fillText(String(i + 1), x - 16, y)
    }
    ctx.textAlign = "left"
    for (const token of line) {
      ctx.fillStyle = token.color
      ctx.fillText(token.text, x, y)
      x += ctx.measureText(token.text).width
    }
  })
  return {
    value: await canvas.convertToBlob(),
    mime: "image/png",
    filename: "code.png",
    metrics: {
      Language:
        Object.keys(languages).find(
          (k) => languages[k] === highlighted.language,
        ) ||
        highlighted.language ||
        "Plain text",
      Lines: lines.length,
    },
  }
}
