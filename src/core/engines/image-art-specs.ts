import { numeric, select, toggle, type Spec, type Field } from "../types"
const text = (key: string, label: string, initial: string): Field => ({
  key,
  label,
  type: "text",
  initial,
})
export const sizes: Record<string, number[]> = {
  "Open Graph": [1200, 630],
  "Full HD": [1920, 1080],
  Square: [1080, 1080],
  Story: [1080, 1920],
  Avatar: [400, 400],
  Card: [800, 600],
  Leaderboard: [728, 90],
  "Medium rectangle": [300, 250],
  Skyscraper: [160, 600],
}
export const imageArtSpecs: Spec[] = [
  ...["meme-generator", "add-caption"].map((id): Spec => {
    const meme = id === "meme-generator"
    return {
      id,
      input: "file",
      accept: "image/*",
      browser: true,
      fields: [
        select(
          "style",
          "Style",
          ["Meme", "Caption bar"],
          meme ? "Meme" : "Caption bar",
        ),
        text("top", "Top text", "When the tool runs locally"),
        text("bottom", "Bottom text", "and nothing gets uploaded"),
        text("caption", "Caption", "Write a caption"),
        select("position", "Caption position", ["Above", "Below"], "Below"),
        text("barColor", "Bar colour", "#ffffff"),
        toggle("uppercase", "UPPERCASE", meme),
        select(
          "font",
          "Typeface",
          ["Impact (meme)", "Sans", "Serif", "Mono", "Handwritten"],
          meme ? "Impact (meme)" : "Sans",
        ),
        numeric("size", "Size (% of width)", 2, 20, 0.5, meme ? 9 : 5),
        text("textColor", "Text colour", meme ? "#ffffff" : "#111111"),
        toggle("outline", "Outline", meme),
        text("outlineColor", "Outline colour", "#000000"),
        select("format", "Export", ["JPG", "PNG"]),
      ],
    }
  }),
  {
    id: "placeholder-image",
    input: "none",
    accept: "",
    browser: true,
    fields: [
      numeric("width", "Width (px)", 1, 8000, 1, 1200),
      numeric("height", "Height (px)", 1, 8000, 1, 630),
      text("label", "Text", ""),
      text("bgColor", "Background", "#e5e5e5"),
      text("textColor", "Text color", "#555555"),
      select("pattern", "Pattern", ["None", "Cross", "Grid"]),
      select("format", "Format", ["PNG", "JPG", "WebP", "SVG"]),
    ],
  },
  {
    id: "image-to-ascii",
    input: "file",
    accept: "image/*",
    browser: true,
    fields: [
      numeric("width", "Width (characters)", 20, 300, 1, 100),
      select("ramp", "Character set", [
        "Standard",
        "Detailed",
        "Blocks",
        "Binary",
        "Dots",
      ]),
      toggle("dark", "Light text on dark background", true),
      toggle("colour", "Colour (HTML and PNG)"),
      select("format", "Export", ["Text", "HTML", "PNG"]),
    ],
  },
  {
    id: "image-watermark",
    input: "files",
    accept: "image/*",
    browser: true,
    fields: [
      text("text", "Watermark text", "© Your Name"),
      text("textColor", "Color", "#ffffff"),
      numeric("size", "Size (%)", 1, 30, 1, 5),
      numeric("opacity", "Opacity (%)", 5, 100, 1, 60),
      select("weight", "Weight", ["Regular", "Bold", "Black"]),
      toggle("shadow", "Drop shadow", true),
      select(
        "position",
        "Placement",
        [
          "top left",
          "center",
          "top right",
          "bottom left",
          "tile",
          "bottom right",
        ],
        "bottom right",
      ),
      select("format", "Output", ["Same", "JPEG", "PNG", "WebP"]),
    ],
  },
]
