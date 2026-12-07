import { numeric, select, toggle, type Spec, type Field } from "../types"
export const artSizes: Record<string, [string, number, number]> = {
  "instagram-post": ["Instagram post", 1080, 1080],
  "instagram-portrait": ["Instagram portrait", 1080, 1350],
  "instagram-story": ["Instagram story / Reel", 1080, 1920],
  "x-post": ["X / Twitter post", 1600, 900],
  "x-header": ["X / Twitter header", 1500, 500],
  "linkedin-post": ["LinkedIn post", 1200, 627],
  "linkedin-banner": ["LinkedIn banner", 1584, 396],
  "youtube-thumbnail": ["YouTube thumbnail", 1280, 720],
  "youtube-banner": ["YouTube channel banner", 2560, 1440],
  "facebook-cover": ["Facebook cover", 1640, 624],
  "og-image": ["Open Graph / link preview", 1200, 630],
  "pinterest-pin": ["Pinterest pin", 1000, 1500],
  profile: ["Profile picture", 800, 800],
}
export const backgrounds = [
  "Solid",
  "Linear gradient",
  "Radial gradient",
  "Mesh gradient",
  "Noise / grain",
  "Dots",
  "Grid",
  "Stripes",
  "Diagonal lines",
  "Checkerboard",
  "Waves",
  "Zigzag",
  "Triangles",
  "Circles",
]
export const artRoutes: Record<string, string> = {
  "social-image-maker": "instagram-post",
  "social-image-resizer": "instagram-post",
  "profile-picture-maker": "profile",
  "og-image-maker": "og-image",
  ...Object.fromEntries(
    [
      "instagram-post",
      "instagram-story",
      "x-post",
      "x-header",
      "linkedin-post",
      "linkedin-banner",
      "youtube-thumbnail",
      "youtube-banner",
    ].map((k) => [k + "-image", k]),
  ),
}
export const safeAreas: Record<string, [number, number]> = {
  "youtube-banner": [1546 / 2560, 423 / 1440],
  "instagram-story": [1, 0.74],
  "x-header": [0.87, 0.73],
  "facebook-cover": [0.78, 0.8],
}
const txt = (key: string, label: string, initial: string): Field => ({
  type: "text",
  key,
  label,
  initial,
})
export const socialArtSpecs: Spec[] = Object.entries(artRoutes).map(
  ([id, preset]) => {
    const empty =
      id === "social-image-resizer" || id === "profile-picture-maker"
    return {
      id,
      input: "optional-file",
      browser: true,
      accept: "image/png,image/webp,image/jpeg,image/avif,image/bmp,image/gif",
      fields: [
        select("preset", "Platform size", Object.keys(artSizes), preset),
        toggle(
          "round",
          "Round (circle crop, transparent PNG)",
          preset === "profile",
        ),
        select("fit", "Photo scaling", ["Fill", "Fit"]),
        numeric("zoom", "Zoom", 50, 300, 1, 100),
        numeric("horizontal", "Horizontal", 0, 100, 1, 50),
        numeric("vertical", "Vertical", 0, 100, 1, 50),
        numeric("darken", "Darken", 0, 80, 1, 25),
        select("background", "Background style", backgrounds, "Mesh gradient"),
        ...["#4D6FFF", "#FFD84D", "#FF6B5E", "#111111"].map((v, i) =>
          txt("color" + (i + 1), "Color " + (i + 1), v),
        ),
        txt(
          "headline",
          "Headline",
          empty ? "" : "Everything you need.\nRight in your browser.",
        ),
        txt("subtitle", "Subtitle", empty ? "" : "Local Toolkit"),
        select("align", "Alignment", ["Left", "Center"]),
        select("box", "Text background", ["Card", "Dark", "None"]),
        numeric("textSize", "Text size", 40, 180, 1, 100),
        txt("ink", "Text color", "#111111"),
        select("format", "Export", ["PNG", "JPG"]),
      ],
    }
  },
)
