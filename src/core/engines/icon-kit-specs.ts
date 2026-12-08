import { numeric, select, toggle, type Spec, type Field } from "../types"
export const iconIds = [
    "favicon-generator",
    "text-favicon",
    "image-to-ico",
    "app-icon-generator",
  ],
  icoSizes = [16, 24, 32, 48, 64, 128, 256],
  iconShapes = ["Square", "Rounded", "Circle"],
  iconSources = ["Image", "Letter / emoji"]
const txt = (key: string, label: string, initial: string): Field => ({
  key,
  label,
  type: "text",
  initial,
})
export const iconSpecs: Spec[] = iconIds.map((id) => ({
  id,
  input: "optional-file",
  accept: "image/*,.svg",
  browser: true,
  fields: [
    select(
      "source",
      "Source",
      iconSources,
      id === "text-favicon" ? iconSources[1] : "Image",
    ),
    txt("text", "Text", "E"),
    txt("color", "Text colour", "#111111"),
    numeric("weight", "Weight", 400, 900, 100, 800),
    select("shape", "Shape", iconShapes),
    numeric("padding", "Padding", 0, 30, 1, id === "text-favicon" ? 6 : 0),
    toggle("fill", "Fill background"),
    txt("bg", "Background", "#FFD84D"),
    ...(id === "image-to-ico"
      ? [txt("sizes", "Sizes in the .ico", "16,32,48")]
      : id === "app-icon-generator"
        ? []
        : [txt("name", "Site name", "My site")]),
  ],
}))
export const snippet =
  '<link rel="icon" href="/favicon.ico" sizes="48x48">\n<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">\n<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">\n<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n<link rel="manifest" href="/site.webmanifest">\n'
export function iconManifest(name: string, bg: string) {
  return JSON.stringify(
    {
      name,
      short_name: name,
      icons: [
        ...[192, 512].map((n) => ({
          src: "/android-chrome-" + n + "x" + n + ".png",
          sizes: n + "x" + n,
          type: "image/png",
        })),
        {
          src: "/maskable-512x512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "maskable",
        },
      ],
      theme_color: bg,
      background_color: bg,
      display: "standalone",
    },
    null,
    2,
  )
}
export function selectedIcons(s: string) {
  const sizes = [
    ...new Set(
      s
        .split(",")
        .filter((v) => v.trim())
        .map(Number),
    ),
  ].sort((a, b) => a - b)
  if (!sizes.length || sizes.some((n) => !icoSizes.includes(n)))
    throw Error("Select one or more supported ICO sizes.")
  return sizes
}
