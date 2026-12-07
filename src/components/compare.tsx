"use client"
import { Slider } from "./ui/slider"
import { useState } from "react"
import { MoveHorizontal } from "lucide-react"
export function Compare({
  source,
  output,
  label,
}: {
  source: string
  output: string
  label?: string
}) {
  const [split, setSplit] = useState(50)
  return (
    <figure className="image-comparison">
      <img src={output} alt="Processed result" />
      <img
        src={source}
        alt="Original image"
        style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
      />
      <figcaption>
        <span>Original</span>
        <span>{label ?? "Output"}</span>
      </figcaption>
      <i style={{ left: split + "%" }}>
        <MoveHorizontal />
      </i>
      <Slider
        className="compare-slider"
        thumbLabel="Comparison divider"
        min={0}
        max={100}
        value={[split]}
        onValueChange={(v) => setSplit(Array.isArray(v) ? v[0] : v)}
      />
    </figure>
  )
}
