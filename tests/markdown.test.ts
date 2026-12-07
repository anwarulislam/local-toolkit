import { expect, test } from "bun:test"
import { runTool } from "../src/core"
test("Markdown tools use the document tree for headings, definitions and GFM", async () => {
  const src =
    "# One\n\n## Two\n\n## Two\n\n[link](https://example.org)\n\n![pic](pic.png)\n\n[ref]: /notes\n\n```\n# ignored\n```"
  expect((await runTool("markdown-toc", src)).value).toBe(
    "- [One](#one)\n  - [Two](#two)\n  - [Two](#two-1)",
  )
  const r = await runTool("markdown-link-extractor", src),
    links = JSON.parse(String(r.metrics?.Rows))
  expect(links.map((v: { line: number }) => v.line)).toEqual([7, 9, 11])
  expect(links[2].kind).toBe("reference")
  expect(
    (await runTool("html-to-markdown", "<p>A <em>short</em> paragraph.</p>"))
      .value,
  ).toBe("A _short_ paragraph.\n")
})
test("Markdown preview strips active content and blocks remote images by default", async () => {
  const result = String(
    (
      await runTool(
        "markdown-editor",
        "# Hello\n\n<script>alert(1)</script>\n\n![logo](https://example.org/p.png)",
      )
    ).value,
  )
  expect(result).not.toContain("<script")
  expect(result).toContain("img-src data: blob:;")
  expect(result).toContain("<h1>Hello</h1>")
  expect((await runTool("markdown-to-html", "# Heading")).value).toBe(
    "<h1>Heading</h1>\n",
  )
})
