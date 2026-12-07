import { numeric, select, type Field, type Spec } from "../types"
const text = (key: string, label: string, initial: string): Field => ({
  key,
  label,
  type: "text",
  initial,
})
export const palettes: Record<string, [string, string]> = {
  Dusk: ["#514880", "#edb8a4"],
  Ocean: ["#174c66", "#84dac4"],
  Ember: ["#913d47", "#f2b264"],
  Mint: ["#a1d3aa", "#39594c"],
  Slate: ["#384658", "#b2bdcc"],
  Aurora: ["#417780", "#a993ca"],
}
export const studioSpecs: Spec[] = [
  {
    id: "screenshot-studio",
    input: "file",
    browser: true,
    accept: ".png,.jpg,.jpeg,.webp,.avif,.gif,.bmp",
    fields: [
      text("annotations", "Annotations (JSON)", "[]"),
      select("background", "Background style", [
        "Gradient",
        "Solid",
        "Blur",
        "None",
      ]),
      select("palette", "Gradient preset", [
        ...Object.keys(palettes),
        "Custom",
      ]),
      text("startColor", "Start color", "#514880"),
      text("endColor", "End color", "#edb8a4"),
      numeric("angle", "Gradient angle (°)", 0, 360, 1, 135),
      select("frame", "Window frame", [
        "Browser",
        "macOS",
        "Windows",
        "Phone",
        "Laptop",
        "None",
      ]),
      select("theme", "Frame appearance", ["Light", "Dark"]),
      text("address", "Address bar", "example.com"),
      numeric("tiltX", "Tilt vertical (°)", -35, 35, 1, 0),
      numeric("tiltY", "Tilt horizontal (°)", -35, 35, 1, 0),
      numeric("radius", "Corner radius (px)", 0, 40, 1, 14),
      numeric("shadow", "Shadow (%)", 0, 100, 1, 55),
      select("aspect", "Canvas aspect", [
        "Auto",
        "16:9",
        "4:3",
        "1:1",
        "4:5",
        "9:16",
      ]),
      numeric("padding", "Padding (%)", 0, 30, 1, 9),
      numeric("rotate", "Rotation (°)", -20, 20, 1, 0),
      text("caption", "Caption text", ""),
      select("position", "Caption position", ["Bottom", "Top"]),
      text("captionColor", "Caption color", "#ffffff"),
      select("format", "Output format", ["PNG", "WebP", "JPEG"]),
      select("scale", "Export scale", ["1×", "2×", "3×", "0.5×", "0.25×"]),
    ],
    sections: [
      {
        title: "Background",
        keys: ["background", "palette", "startColor", "endColor", "angle"],
      },
      { title: "Frame", keys: ["frame", "theme", "address", "radius"] },
      { title: "Layout", keys: ["padding", "shadow", "aspect"] },
      { title: "Perspective", keys: ["rotate", "tiltX", "tiltY"] },
      { title: "Caption", keys: ["caption", "position", "captionColor"] },
      { title: "Export", keys: ["format", "scale"] },
    ],
    note: "The preview updates as you edit. Export saves the rendered frame and caption as one image.",
  },
]

export const framePresets: Record<string, string> = {
  "browser-mockup": "Browser",
  "macos-window-frame": "macOS",
  "windows-window-frame": "Windows",
  "phone-mockup": "Phone",
  "laptop-mockup": "Laptop",
}
export const isStudio = (id: string) =>
  id === "screenshot-studio" || Object.hasOwn(framePresets, id)
for (const [id, frame] of Object.entries(framePresets)) {
  const s = studioSpecs[0]
  studioSpecs.push({
    ...s,
    id,
    fields: s.fields.map((f) =>
      f.key === "frame" && f.type === "select"
        ? { ...f, initial: frame }
        : f.key === "theme" && f.type === "select"
          ? { ...f, initial: "Dark" }
          : f.key === "palette" && f.type === "select"
            ? { ...f, initial: "Custom" }
            : f.key === "startColor" && f.type === "text"
              ? { ...f, initial: "#7c3aed" }
              : f.key === "endColor" && f.type === "text"
                ? { ...f, initial: "#06b6d4" }
                : f,
    ),
    sections: s.sections?.filter((s) => s.title !== "Caption"),
  })
}
