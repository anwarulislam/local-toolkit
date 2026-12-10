import { numeric, select, toggle, type Spec } from "../types"
export const languages: Record<string, string> = {
  JavaScript: "javascript",
  TypeScript: "typescript",
  Python: "python",
  CSS: "css",
  HTML: "xml",
  JSON: "json",
  Shell: "bash",
  Go: "go",
  Rust: "rust",
  "Java / C#": "java",
  "C / C++": "cpp",
  SQL: "sql",
  PHP: "php",
  Ruby: "ruby",
  YAML: "yaml",
  "Plain text": "plaintext",
}
export const backdrops: Record<string, string[]> = {
  Sunset: ["#fb7185", "#fdba74"],
  Acid: ["#a3e635", "#22d3ee"],
  Ocean: ["#2563eb", "#2dd4bf"],
  Violet: ["#818cf8", "#d946ef"],
  Mono: ["#475569", "#cbd5e1"],
  Yellow: ["#facc15", "#fde68a"],
  None: [],
}
export const codeImageSpecs: Spec[] = [
  {
    id: "code-to-image",
    input: "text-or-file",
    accept:
      ".txt,.ts,.js,.py,.css,.html,.json,.sh,.go,.rs,.java,.cpp,.sql,.rb,.yml",
    browser: true,
    example:
      "// Compress text locally\nasync function compress(text) {\n  const source = new Blob([text]).stream();\n  const gzip = new CompressionStream('gzip');\n  return new Response(source.pipeThrough(gzip));\n}\n",
    sections: [
      { title: "Code", keys: ["language", "title", "controls", "numbers"] },
      {
        title: "Style",
        keys: ["theme", "backdrop", "font", "padding", "scale"],
      },
    ],
    fields: [
      select("language", "Language", [
        "Auto-detect",
        ...Object.keys(languages),
      ]),
      {
        key: "title",
        label: "Window title",
        type: "text",
        initial: "compress.ts",
      },
      toggle("controls", "Window controls", true),
      toggle("numbers", "Line numbers", true),
      select("theme", "Theme", ["Ink", "Paper", "Midnight", "Solar"]),
      select("backdrop", "Background", Object.keys(backdrops)),
      numeric("font", "Font size", 10, 28, 1, 15),
      numeric("padding", "Padding", 16, 128, 1, 56),
      numeric("scale", "Export scale", 1, 4, 1, 2),
    ],
  },
]
