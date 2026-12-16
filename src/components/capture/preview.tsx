"use client"
import { useRef, useEffect } from "react"
export function CapturePreview({
  stream,
  mirror,
}: {
  stream: MediaStream | null
  mirror: boolean
}) {
  const v = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const el = v.current
    if (!el) return
    el.srcObject = stream
    if (stream) void el.play().catch(() => {})
    return () => {
      el.pause()
      el.srcObject = null
    }
  }, [stream])
  return (
    <video
      aria-label="Live preview"
      className="absolute inset-0 size-full object-contain"
      style={{ transform: mirror ? "scaleX(-1)" : undefined }}
      hidden={!stream}
      muted
      autoPlay
      playsInline
      ref={v}
    />
  )
}
export function MicMeter({
  stream,
  phase,
}: {
  stream: MediaStream | null
  phase: "idle" | "recording" | "paused"
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const paused = useRef(false)
  const peaks = useRef(new Float32Array(120))
  useEffect(() => {
    paused.current = phase === "paused"
    if (phase === "idle") peaks.current.fill(0)
  }, [phase, stream])
  useEffect(() => {
    const canvas = ref.current,
      x = canvas?.getContext("2d")
    if (!canvas || !x || !stream || typeof AudioContext === "undefined") return
    const ctx = new AudioContext(),
      source = ctx.createMediaStreamSource(stream),
      analyser = ctx.createAnalyser()
    source.connect(analyser)
    analyser.fftSize = 2048
    const samples = new Float32Array(analyser.fftSize)
    void ctx.resume().catch(() => {})
    const timer = setInterval(() => {
      if (paused.current) return
      analyser.getFloatTimeDomainData(samples)
      let peak = 0
      for (const sample of samples) peak = Math.max(peak, Math.abs(sample))
      const bars = peaks.current
      bars.copyWithin(0, 1)
      bars[bars.length - 1] = Math.sqrt(peak)
      x.clearRect(0, 0, canvas.width, canvas.height)
      bars.forEach((v, i) => {
        const h = Math.max(6, v * 184)
        x.fillStyle = v > 0.99 ? "#ffb562" : "#ff617b"
        x.beginPath()
        x.roundRect(i * 10 + 2, 96 - h / 2, 6, h, 3)
        x.fill()
      })
    }, 40)
    return () => {
      clearInterval(timer)
      source.disconnect()
      void ctx.close()
    }
  }, [stream])
  return (
    <div className="relative flex h-28 w-full items-center justify-center overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
      {stream ? (
        <canvas
          ref={ref}
          width={1200}
          height={192}
          className="h-24 w-full"
          role="img"
          aria-label="Microphone waveform"
        />
      ) : (
        <svg
          aria-hidden="true"
          viewBox="0 0 600 96"
          preserveAspectRatio="none"
          className="h-24 w-full"
        >
          {Array.from({ length: 120 }, (_, i) => {
            const h = Math.round(
              3 +
                Math.pow(Math.sin(i * 0.107), 4) *
                  (12 + Math.sin(i * 1.73) ** 2 * 55) *
                  Math.sin((i * Math.PI) / 120),
            )
            return (
              <rect
                key={i}
                x={i * 5 + 1}
                y={48 - h / 2}
                width="3"
                height={h}
                rx="1.5"
                fill="#ff778d"
                opacity=".58"
              />
            )
          })}
        </svg>
      )}
    </div>
  )
}
