import { useEffect, useRef } from "react"
import { audioClock } from "@/core/engines/pcm"
export function Timeline({
  peaks,
  duration,
  color = "#fb5274",
  range,
  select,
  time,
  seek,
}: {
  peaks?: Float32Array
  duration: number
  color?: string
  range?: [number, number] | null
  select?: (r: [number, number]) => void
  time: number
  seek: (t: number) => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    [start, end] = range ?? [0, duration],
    gap = Math.min(0.05, duration / 2),
    percent = (n: number) => Math.min(100, (100 * n) / duration) + "%"
  useEffect(() => {
    const c = canvas.current,
      ctx = c?.getContext("2d")
    if (!c || !ctx || !peaks) return
    function draw() {
      if (!c || !ctx || !peaks) return
      const w = c.clientWidth,
        h = c.clientHeight,
        scale = window.devicePixelRatio
      c.width = w * scale
      c.height = h * scale
      ctx.scale(scale, scale)
      const bars = Math.ceil(w / 4),
        max = Math.max(0.01, ...peaks)
      ctx.fillStyle = color
      for (let i = 0; i < bars; i++) {
        let peak = 0
        for (
          let j = Math.floor((i * peaks.length) / bars);
          j < ((i + 1) * peaks.length) / bars;
          j++
        )
          peak = Math.max(peak, peaks[j])
        const height = Math.max(3, Math.sqrt(peak / max) * (h - 12))
        ctx.beginPath()
        ctx.roundRect(4 * i, (h - height) / 2, 2.6, height, 2)
        ctx.fill()
      }
    }
    const observer = new ResizeObserver(draw)
    observer.observe(c)
    return () => observer.disconnect()
  }, [peaks, color])
  return (
    <div className="relative my-1 h-16 rounded-md focus-within:ring-1 focus-within:ring-ring">
      <canvas
        ref={canvas}
        aria-label="Recording waveform"
        role="img"
        className="absolute inset-0 h-full w-full"
        style={{
          maskImage: `linear-gradient(to right, black ${percent(time)}, rgb(0 0 0 / 55%) ${percent(time)})`,
        }}
      />
      {!peaks && (
        <div className="absolute inset-x-0 top-1/2 h-1 rounded-full bg-muted-foreground/40" />
      )}
      <div
        className="pointer-events-none absolute inset-y-0 w-0.5 rounded bg-current"
        style={{ left: percent(time) }}
      />
      <input
        type="range"
        aria-label="Seek recording"
        min={0}
        max={duration}
        step="any"
        value={Math.min(duration, time)}
        aria-valuetext={audioClock(time)}
        onChange={(e) => seek(e.target.valueAsNumber)}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
      {range && select && (
        <>
          <div
            className="pointer-events-none absolute inset-y-0 left-0 bg-background/80"
            style={{ width: percent(start) }}
          />
          <div
            className="pointer-events-none absolute inset-y-0 right-0 bg-background/80"
            style={{ left: percent(end) }}
          />
          <div
            className="pointer-events-none absolute inset-y-0 border-y-2 border-primary bg-primary/5"
            style={{ left: percent(start), right: percent(duration - end) }}
          />
          {([start, end] as const).map((value, i) => (
            <input
              key={i}
              type="range"
              className="capture-trim"
              style={{ transform: i ? "translateX(6px)" : "translateX(-6px)" }}
              aria-label={i ? "Trim end" : "Trim start"}
              min={0}
              max={duration}
              step={0.01}
              value={value}
              aria-valuetext={audioClock(value)}
              onChange={(e) => {
                const v = Math.min(duration, e.target.valueAsNumber)
                select(
                  i
                    ? [start, Math.max(start + gap, v)]
                    : [Math.min(end - gap, v), end],
                )
              }}
            />
          ))}
        </>
      )}
    </div>
  )
}
