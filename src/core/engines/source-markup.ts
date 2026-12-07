import type { ChildNode } from "domhandler"
import type { CssNode } from "css-tree"
export async function formatHtml(s: string, min: boolean, indent: string) {
  const { parseDocument } = await import("htmlparser2"),
    { default: render } = await import("dom-serializer"),
    { isTag } = await import("domhandler"),
    doc = parseDocument(s, {
      decodeEntities: false,
      lowerCaseTags: false,
      lowerCaseAttributeNames: false,
    }),
    raw = (n: ChildNode) => render(n, { encodeEntities: false }),
    block =
      /^(html|head|body|main|header|footer|section|article|aside|nav|div|p|ul|ol|li|table|thead|tbody|tr|td|th|h[1-6]|title|style|script|form|blockquote|figure|figcaption|details|summary)$/i
  const token = (n: ChildNode, level: number): string => {
    if (level > 256) throw new Error("Markup nesting exceeds 256 levels.")
    if (!isTag(n))
      return n.type === "text" ? n.data.replace(/\s+/g, " ") : raw(n)
    const name = n.name.toLowerCase()
    if (["pre", "textarea", "code", "svg", "math"].includes(name)) return raw(n)
    const text = raw(n),
      empty = !n.children.length
    if (empty) return text
    const open = raw(
        Object.assign(Object.create(Object.getPrototypeOf(n)), n, {
          children: [],
        }),
      ).replace(
        new RegExp("</" + n.name.replace(/[^\w-]/g, "") + "\u003e$", "i"),
        "",
      ),
      close = "</" + n.name + ">"
    if (name === "script" || name === "style") {
      const content = n.children.map(raw).join("")
      return min
        ? open + content + close
        : open +
            "\n" +
            indent.repeat(level + 1) +
            content +
            "\n" +
            indent.repeat(level) +
            close
    }
    if (min || !block.test(name))
      return open + n.children.map((v) => token(v, level + 1)).join("") + close
    const lines: string[] = []
    let inline = ""
    const flush = () => {
      if (inline.trim()) lines.push(indent.repeat(level + 1) + inline.trim())
      inline = ""
    }
    for (const c of n.children) {
      if (isTag(c) && block.test(c.name)) {
        flush()
        lines.push(indent.repeat(level + 1) + token(c, level + 1))
      } else inline += token(c, level + 1)
    }
    flush()
    return (
      open +
      (lines.length
        ? "\n" + lines.join("\n") + "\n" + indent.repeat(level)
        : "") +
      close
    )
  }
  const out = doc.children
    .map((c) => token(c, 0))
    .filter((v) => v.trim())
    .join(min ? "" : "\n")
  return min ? out : out + (out ? "\n" : "")
}
export async function formatCss(s: string, min: boolean, indent: string) {
  const cs = await import("css-tree"),
    ast = cs.parse(s, { positions: true, parseCustomProperty: true })
  if (min) return cs.generate(ast)
  const tab = (n: number) => indent.repeat(n),
    print = (node: CssNode, depth: number): string => {
      if (depth > 256) throw new Error("CSS nesting exceeds 256 levels.")
      if (node.type === "StyleSheet")
        return node.children
          .toArray()
          .map((n) => print(n, depth))
          .join("\n\n")
      if (node.type === "Rule" || node.type === "Atrule") {
        const pre =
          node.type === "Rule"
            ? node.prelude.type === "SelectorList"
              ? node.prelude.children
                  .toArray()
                  .map((v) => cs.generate(v))
                  .join(",\n" + tab(depth))
              : cs.generate(node.prelude)
            : "@" +
              node.name +
              (node.prelude
                ? " " +
                  cs
                    .generate(node.prelude)
                    .replace(/(\([\w-]+):(?=[\w.-])/g, "$1: ")
                : "")
        if (!node.block) return tab(depth) + pre + ";"
        const ns = node.block.children.toArray()
        return (
          tab(depth) +
          pre +
          " {\n" +
          ns
            .map(
              (n, i) =>
                print(n, depth + 1) +
                (n.type === "Declaration" &&
                (i < ns.length - 1 ||
                  s
                    .slice(n.loc?.end.offset, node.block?.loc?.end.offset)
                    .trimStart()
                    .startsWith(";"))
                  ? ";"
                  : ""),
            )
            .join("\n") +
          "\n" +
          tab(depth) +
          "}"
        )
      }
      if (node.type === "Declaration")
        return (
          tab(depth) +
          node.property +
          ": " +
          cs.generate(node.value) +
          (node.important ? " !important" : "")
        )
      return tab(depth) + cs.generate(node)
    }
  const out = print(ast, 0)
  return out + (out ? "\n" : "")
}
