import { select, toggle, type Spec } from "../types"
export const mdIds = [
  "markdown-formatter",
  "markdown-to-html",
  "html-to-markdown",
  "markdown-toc",
  "markdown-link-extractor",
  "markdown-editor",
  "markdown-preview",
]
export const mdSample =
    "# Local Toolkit\n\nWrite **locally** and keep a copy on your device.\n\n## Features\n\n* Edit images\n* Format text\n\n## Links\n\nSee the [guide](https://example.com/docs) and ![example](logo.png).\n\n[releases]: https://example.com/releases\n",
  htmlSample =
    '<h1>Release notes</h1><p>We added <strong>dark mode</strong> and a <a href="https://example.com/blog">guide</a>.</p><ul><li>Local export</li><li>Keyboard navigation</li></ul>',
  draftSample =
    "# Markdown Editor\n\nWrite on the left and see the result on the right. Drafts are saved on this device.\n\n## Features\n\n| Tool | Runs |\n| --- | --- |\n| Preview | Locally |\n| Export | Locally |\n\n- [x] Write\n- [ ] Ship\n\n```js\nconst local = true\n```\n"
export const markdownSpecs: Spec[] = mdIds.map((id) => ({
  id,
  input: "text",
  accept:
    id === "html-to-markdown"
      ? ".html,.htm,text/html"
      : ".md,.markdown,.txt,text/markdown",
  example:
    id === "html-to-markdown"
      ? htmlSample
      : id === "markdown-editor" || id === "markdown-preview"
        ? draftSample
        : mdSample,
  fields:
    id === "markdown-toc"
      ? [
          select("depth", "Levels", ["H1–H2", "H1–H3", "All"], "H1–H3"),
          toggle("numbered", "Numbered"),
        ]
      : id === "markdown-editor" || id === "markdown-preview"
        ? [toggle("remote", "Load remote images")]
        : [],
}))
