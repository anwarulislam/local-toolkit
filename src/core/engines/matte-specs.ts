import { select, numeric, toggle, type Spec } from "../types"
export const matteMethods = ["From edges", "Everywhere", "Green screen"]
export const matteSpecs: Spec[] = [
  "remove-background",
  "remove-white-background",
  "signature-extractor",
  "green-screen-remover",
].map((id) => ({
  id,
  input: "file",
  browser: true,
  accept: ".png,.jpg,.jpeg,.avif,.bmp,.webp,.gif",
  fields: [
    select(
      "method",
      "Method",
      matteMethods,
      id === "green-screen-remover"
        ? "Green screen"
        : id === "remove-background"
          ? "From edges"
          : "Everywhere",
    ),
    {
      type: "text",
      key: "target",
      label: "Background colour",
      initial: id === "remove-white-background" ? "#ffffff" : "auto",
    },
    numeric(
      "tolerance",
      "Tolerance",
      1,
      95,
      1,
      id === "green-screen-remover" ? 50 : 12,
    ),
    numeric("softness", "Edge softness", 0, 6, 0.5, 1),
    toggle("fringe", "Remove colour fringe", true),
    toggle("replace", "Replace with a colour"),
    { type: "text", key: "color", label: "New background", initial: "#ffffff" },
    select("format", "Output", ["PNG", "WebP"]),
  ],
}))
