"use client"
import { useState } from "react"
export function Compare({
  source,
  output,
}: {
  source: string
  output: string
}) {
  const [split, setSplit] = useState(50)
  return (
    <figure className="compare">
      <figcaption>Original / result</figcaption>
      <div className="compare-frame">
        <img src={output} alt="Processed result" />
        <img
          src={source}
          alt="Original image"
          style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
        />
        <i style={{ left: split + "%" }} />
      </div>
      <label>
        Comparison divider
        <input
          aria-label="Comparison divider"
          type="range"
          min="0"
          max="100"
          value={split}
          onChange={(e) => setSplit(Number(e.target.value))}
        />
      </label>
    </figure>
  )
}
