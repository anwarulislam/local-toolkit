import { numeric, select, toggle, type Spec } from "../types"
const samples = {
  Text: "Meeting notes\n\nAttendees: Ada, Alan, Grace\n\n1. Review the PDF export.\n2. Plan the next release.",
  Markdown:
    "# Meeting notes\n\n- Review the **PDF export**.\n- Plan the next release.",
  HTML: "<h1>Meeting notes</h1>\n<p>Review the <strong>PDF export</strong>.</p>",
}
export const printSpecs: Spec[] = Object.entries(samples).map(
  ([source, example]) => ({
    id: source.toLowerCase() + "-to-pdf",
    input: "text",
    accept: ".txt,.md,.markdown,.html,.htm",
    browser: true,
    example,
    fields: [
      select("source", "Source", Object.keys(samples), source),
      { key: "title", label: "Title (optional)", type: "text", initial: "" },
      select("paper", "Paper", ["Letter", "A4"]),
      select("font", "Font", ["Sans", "Serif", "Mono"]),
      numeric("size", "Font size (pt)", 7, 24, 1, 11),
      numeric("margin", "Margins (pt)", 18, 108, 1, 54),
      toggle("numbers", "Page numbers", true),
    ],
  }),
)
