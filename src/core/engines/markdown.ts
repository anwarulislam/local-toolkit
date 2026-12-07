import { unified } from "unified"
import parse from "remark-parse"
import gfm from "remark-gfm"
import stringify from "remark-stringify"
import toHast from "remark-rehype"
import raw from "rehype-raw"
import sanitize from "rehype-sanitize"
import htmlString from "rehype-stringify"
import htmlParse from "rehype-parse"
import toMarkdown from "rehype-remark"
import GithubSlugger from "github-slugger"
import { toString as nodeText } from "mdast-util-to-string"
import { visit } from "unist-util-visit"
import type { Engine } from "../types"
const markdown = () => unified().use(parse).use(gfm),
  opts = {
    bullet: "-" as const,
    emphasis: "_" as const,
    fences: true,
    listItemIndent: "one" as const,
  }
export type MarkdownLink = {
  line: number
  kind: string
  text: string
  url: string
}
export function markdownLinks(s: string) {
  const rows: MarkdownLink[] = [],
    tree = markdown().parse(s)
  visit(tree, (n) => {
    if (n.type === "link" || n.type === "image" || n.type === "definition")
      rows.push({
        line: n.position?.start.line || 1,
        kind: n.type === "definition" ? "reference" : n.type,
        text:
          n.type === "image"
            ? n.alt || ""
            : n.type === "definition"
              ? n.label || n.identifier
              : nodeText(n),
        url: n.url,
      })
  })
  return rows
}
export function markdownToc(s: string, max: number, numbered: boolean) {
  const slug = new GithubSlugger(),
    rows: { depth: number; label: string; anchor: string }[] = []
  visit(markdown().parse(s), "heading", (n) => {
    const label = nodeText(n),
      anchor = slug.slug(label)
    if (n.depth <= max) rows.push({ depth: n.depth, label, anchor })
  })
  const base = Math.min(...rows.map((v) => v.depth)),
    counts: number[] = []
  return {
    count: rows.length,
    text: rows
      .map((v) => {
        const i = v.depth - base
        counts.length = i + 1
        counts[i] = (counts[i] || 0) + 1
        return (
          "  ".repeat(i) +
          (numbered ? counts[i] + "." : "-") +
          " [" +
          v.label
            .replaceAll("\\", "\\\\")
            .replaceAll("[", "\\[")
            .replaceAll("]", "\\]") +
          "](#" +
          v.anchor +
          ")"
        )
      })
      .join("\n"),
  }
}
export function renderMarkdown(s: string) {
  return String(
    markdown()
      .use(toHast, { allowDangerousHtml: true })
      .use(raw)
      .use(sanitize)
      .use(htmlString)
      .processSync(s),
  )
}
export function standaloneHtml(html: string, remote = false) {
  return (
    '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data: blob:' +
    (remote ? " https: http:" : "") +
    "; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'\"><title>Document</title><style>body{max-width:48rem;margin:2.5rem auto;padding:0 1.2rem;font:16px/1.6 system-ui;color:#20202b;background:#fff;overflow-wrap:anywhere}pre{padding:1rem;overflow:auto;background:#f3f4f7}code{font-family:monospace}table{border-collapse:collapse}th,td{border:1px solid #ccc;padding:.35rem .6rem}blockquote{border-left:3px solid #aaa;margin-left:0;padding-left:1rem}img{max-width:100%}</style></head><body>\n" +
    html +
    "\n</body></html>"
  )
}
export const runMarkdown: Engine = (input, o, id) => {
  const s = String(input),
    metrics: Record<string, string | number> = {},
    bytes = (s: string) => new TextEncoder().encode(s).length
  let value = "",
    ext = "md",
    mime = "text/markdown"
  if (id === "markdown-link-extractor") {
    const rows = markdownLinks(s)
    value = rows.map((r) => r.url).join("\n")
    metrics.Rows = JSON.stringify(rows)
    metrics.status = rows.length + " links"
    ext = "txt"
    mime = "text/plain"
  } else if (id === "markdown-toc") {
    const toc = markdownToc(
      s,
      o.depth === "All" ? 6 : o.depth === "H1–H2" ? 2 : 3,
      !!o.numbered,
    )
    value = toc.text
    metrics.status = toc.count + " headings"
  } else if (id === "html-to-markdown")
    value = String(
      unified()
        .use(htmlParse, { fragment: true })
        .use(sanitize)
        .use(toMarkdown)
        .use(gfm)
        .use(stringify, opts)
        .processSync(s),
    )
  else if (id === "markdown-formatter")
    value = String(markdown().use(stringify, opts).processSync(s))
  else {
    const html = renderMarkdown(s)
    value =
      id === "markdown-to-html"
        ? html + (html ? "\n" : "")
        : standaloneHtml(html, !!o.remote)
    ext = "html"
    mime = "text/html"
    if (id !== "markdown-to-html") metrics.HTML = html
  }
  metrics.status ??= bytes(value) + " bytes"
  return { value, filename: "document." + ext, mime, metrics }
}
