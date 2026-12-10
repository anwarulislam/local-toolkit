import { numeric, type Spec } from "../types"
export const stacks: Record<string, string> = {
  Inter: "'Inter Variable', sans-serif",
  "System UI": "system-ui, sans-serif",
  "Helvetica / Arial": "Helvetica, Arial, sans-serif",
  "Avenir / Futura": "Avenir, Futura, sans-serif",
  "Gill Sans / Optima": "'Gill Sans', Optima, sans-serif",
  "Verdana / Tahoma": "Verdana, Tahoma, sans-serif",
  Georgia: "Georgia, serif",
  "Palatino / Book Antiqua": "Palatino, 'Book Antiqua', serif",
  "Garamond / Baskerville": "Garamond, Baskerville, serif",
  Times: "'Times New Roman', Times, serif",
  "Didot / Bodoni": "Didot, 'Bodoni 72', serif",
  "Rockwell / slab": "Rockwell, serif",
  Monospace: "ui-monospace, monospace",
  Courier: "'Courier New', monospace",
}
export const pairings: Record<string, string[]> = {
  Editorial: ["Didot / Bodoni", "Georgia"],
  Modern: ["Inter", "System UI"],
  Classic: ["Times", "Helvetica / Arial"],
  Friendly: ["Avenir / Futura", "Gill Sans / Optima"],
  Technical: ["Monospace", "Inter"],
  Bookish: ["Garamond / Baskerville", "Palatino / Book Antiqua"],
}
export const fontSpecs: Spec[] = [
  {
    id: "font-pairing",
    input: "optional-file",
    accept: ".ttf,.otf,.woff,.woff2",
    fields: [
      {
        key: "heading",
        type: "text",
        label: "Heading font",
        initial: pairings.Editorial[0],
      },
      { key: "body", type: "text", label: "Body font", initial: "Georgia" },
      numeric("weight", "Heading weight", 100, 900, 100, 700),
      numeric("size", "Body size (px)", 12, 24, 1, 17),
      numeric("scale", "Heading scale", 1.2, 4, 0.1, 2.4),
      numeric("height", "Line height", 1.1, 2.1, 0.1, 1.6),
    ],
  },
  {
    id: "font-inspector",
    input: "file",
    accept: ".ttf,.otf,.woff,.woff2,.ttc",
    fields: [],
  },
]
