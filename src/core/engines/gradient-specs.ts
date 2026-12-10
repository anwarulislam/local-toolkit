import { numeric, select, type Spec } from "../types"
export const gradients: Record<string, string[]> = {
  Dusk: ["#1e1b4b", "#7c3aed", "#f472b6"],
  Ocean: ["#082f49", "#0284c7", "#67e8f9"],
  Ember: ["#451a03", "#ea580c", "#fde68a"],
  Mint: ["#064e3b", "#10b981", "#a7f3d0"],
  Slate: ["#0f172a", "#64748b", "#e2e8f0"],
  Aurora: ["#312e81", "#06b6d4", "#a3e635"],
}
export type Stop = { color: string; position: number }
export const makeStops = (colors: string[]): Stop[] =>
  colors.map((color, i) => ({ color, position: [0, 55, 100][i] }))
export const gradientSpecs: Spec[] = [
  {
    id: "gradient-generator",
    input: "none",
    browser: true,
    accept: "",
    fields: [
      select("type", "Type", ["Linear", "Radial", "Conic"]),
      numeric("angle", "Angle", 0, 360, 1, 135),
      {
        key: "stops",
        type: "text",
        label: "Color stops (JSON)",
        initial: JSON.stringify(makeStops(gradients.Dusk)),
      },
      numeric("width", "Width", 1, 8192, 1, 1920),
      numeric("height", "Height", 1, 8192, 1, 1080),
      select("format", "Export", ["CSS", "PNG"]),
    ],
  },
]
