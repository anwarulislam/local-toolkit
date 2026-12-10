import { numeric, toggle, select, type Spec } from "../types"
export const svgSpecs: Spec[] = [
  "svg-tools",
  "svg-optimizer",
  "svg-to-png",
  "svg-inspector",
].map((id) => ({
  id,
  input: "text-or-file",
  browser: true,
  accept: ".svg,image/svg+xml",
  fields: [
    toggle("comments", "Remove comments", true),
    toggle("metadata", "Remove metadata", true),
    toggle("titles", "Remove title and description"),
    toggle("editor", "Remove editor data", true),
    toggle("groups", "Remove empty groups", true),
    toggle("whitespace", "Collapse whitespace", true),
    toggle("dimensions", "Remove width/height (keep viewBox)"),
    select("precision", "Number precision", ["Off", "1", "2", "3", "5"], "Off"),
    select("scale", "Scale", ["1", "2", "3", "4", "8", "Custom"]),
    numeric("width", "Custom width (px)", 1, 16384, 1, 1024),
  ],
  sections: [
    {
      title: "Optimize",
      keys: [
        "comments",
        "metadata",
        "titles",
        "editor",
        "groups",
        "whitespace",
        "dimensions",
        "precision",
      ],
    },
    { title: "Export PNG", keys: ["scale", "width"] },
  ],
}))
