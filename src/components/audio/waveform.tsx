"use client"
import { useEffect, useRef } from "react"
export function Waveform({
  peaks,
  color = "currentColor",
  bg,
  overlay,
}: {
  peaks: Float32Array
  color?: string
  bg?: string
  overlay?: React.ReactNode
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const draw = () => {
      const w = c.clientWidth || 640,
        h = c.clientHeight || 140
      c.width = w * devicePixelRatio
      c.height = h * devicePixelRatio
      const x = c.getContext("2d")
      if (!x) return
      x.scale(devicePixelRatio, devicePixelRatio)
      if (bg) {
        x.fillStyle = bg
        x.fillRect(0, 0, w, h)
      }
      x.fillStyle = color === "currentColor" ? getComputedStyle(c).color : color
      for (let i = 0; i < w; i++) {
        const amp = Math.max(
          0.5,
          peaks[Math.floor((i * peaks.length) / w)] * h * 0.48,
        )
        x.fillRect(i, h / 2 - amp, 1, amp * 2)
      }
    }
    const ob = new ResizeObserver(draw)
    ob.observe(c)
    draw()
    return () => ob.disconnect()
  }, [peaks, color, bg])
  return (
    <div className="waveform">
      <canvas ref={ref} aria-label="Audio waveform" role="img" />
      {overlay}
    </div>
  )
}
