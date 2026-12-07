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
      style={{ transform: mirror ? "scaleX(-1)" : undefined }}
      hidden={!stream}
      muted
      autoPlay
      playsInline
      ref={v}
    />
  )
}
export function MicMeter({ stream }: { stream: MediaStream | null }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!stream?.getAudioTracks().length || !ref.current) return
    const c = ref.current,
      x = c.getContext("2d")
    if (!x) return
    const ctx = new AudioContext(),
      source = ctx.createMediaStreamSource(stream),
      a = ctx.createAnalyser()
    source.connect(a)
    a.fftSize = 512
    const bytes = new Uint8Array(a.fftSize)
    let id = 0
    void ctx.resume().catch(() => {})
    const draw = () => {
      a.getByteTimeDomainData(bytes)
      x.clearRect(0, 0, c.width, c.height)
      x.strokeStyle = getComputedStyle(c).color
      x.beginPath()
      bytes.forEach((b, i) => {
        const y = (b / 255) * c.height
        if (i) x.lineTo((i * c.width) / bytes.length, y)
        else x.moveTo(0, y)
      })
      x.stroke()
      id = requestAnimationFrame(draw)
    }
    draw()
    return () => {
      cancelAnimationFrame(id)
      x.clearRect(0, 0, c.width, c.height)
      source.disconnect()
      void ctx.close()
    }
  }, [stream])
  return (
    <canvas
      ref={ref}
      height="90"
      width="720"
      aria-label="Microphone waveform"
      role="img"
    />
  )
}
