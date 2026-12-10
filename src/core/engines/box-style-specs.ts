import { numeric, select, type Spec } from "../types"
export type Shadow = {
  x: number
  y: number
  blur: number
  spread: number
  opacity: number
  color: string
  inset: boolean
}
const layer = (
  y: number,
  blur: number,
  spread: number,
  opacity: number,
  inset = false,
): Shadow => ({ x: 0, y, blur, spread, opacity, color: "#000000", inset })
export const shadows: Record<string, Shadow[]> = {
  Subtle: [layer(1, 3, 0, 12)],
  Medium: [layer(4, 6, -1, 20), layer(2, 4, -2, 15)],
  Large: [layer(20, 25, -5, 35), layer(8, 10, -6, 25)],
  Floating: [layer(30, 60, -15, 32)],
  Inner: [layer(2, 6, 0, 30, true)],
  Ring: [layer(0, 0, 3, 25)],
}
export const corners = ["Top left", "Top right", "Bottom right", "Bottom left"]
export const boxStyleSpecs: Spec[] = ["css-shadow", "border-radius"].map(
  (id) => ({
    id,
    input: "none",
    accept: "",
    fields: [
      {
        key: "layers",
        label: "Shadow layers (JSON)",
        type: "text",
        initial: JSON.stringify(shadows.Large),
      },
      select("units", "Units", ["px", "rem"]),
      ...corners.map((name, i) =>
        numeric(
          "corner" + i,
          name,
          0,
          120,
          1,
          id === "css-shadow" ? 12 : [40, 8, 40, 8][i],
        ),
      ),
    ],
  }),
)
