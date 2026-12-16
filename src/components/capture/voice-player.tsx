import { useEffect, useRef, useState, type ReactNode } from "react"
import {
  Pause,
  Play,
  RotateCcw,
  Scissors,
  Volume2,
  VolumeX,
} from "lucide-react"
import type { Result } from "@/core"
import { audioClock, decodeAudio, envelope, seconds } from "@/core/engines/pcm"
import { editSelection, wavResult } from "@/core/engines/audio-edit"
import { Button } from "../ui/button"
import { downloadResult } from "../pdf/use-document"
import { MediaError } from "../video/use-video"

export function VoicePlayer({
  url,
  result,
  name,
  title,
  actions,
  locked,
  trimmed,
  replace,
}: {
  url: string
  result: Result
  name: string
  title: ReactNode
  actions: ReactNode
  locked: boolean
  trimmed: boolean
  replace: (r?: Result) => void
}) {
  const audio = useRef<HTMLAudioElement>(null),
    blob = result.value as Blob,
    [playing, setPlaying] = useState(false),
    [time, setTime] = useState(0),
    [volume, setVolume] = useState(1),
    [wave, setWave] = useState<{ peaks: Float32Array; duration: number }>(),
    [error, setError] = useState(""),
    [saving, setSaving] = useState(false),
    [range, setRange] = useState<[number, number] | null>(null),
    duration = wave?.duration || Number(result.metrics?.Duration) || 0.01,
    [start, end] = range ?? [0, duration]
  useEffect(() => {
    if (!url) return
    const el = audio.current
    let alive = true
    void decodeAudio(blob)
      .then((pcm) => {
        if (alive)
          setWave({ peaks: envelope(pcm, 2048), duration: seconds(pcm) })
      })
      .catch(() => {
        if (alive)
          setError(
            "Waveform and editing unavailable for this recording. You can still play or download the original.",
          )
      })
    return () => {
      el?.pause()
      alive = false
    }
  }, [blob, url])
  useEffect(() => {
    const el = audio.current
    if (!el || !playing) return
    let frame = 0
    function tick() {
      if (!el) return
      if (range && el.currentTime >= end) {
        el.pause()
        el.currentTime = start
        setTime(start)
        return
      }
      setTime(el.currentTime)
      frame = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(frame)
  }, [playing, range, start, end])
  function seek(value: number) {
    const pos = Math.max(start, Math.min(end, value))
    if (audio.current) audio.current.currentTime = pos
    setTime(pos)
  }
  function toggle() {
    const el = audio.current
    if (!el) return
    if (!el.paused) {
      el.pause()
      return
    }
    if (el.currentTime < start || el.currentTime >= end || el.ended) seek(start)
    void el
      .play()
      .catch(() => setError("Playback failed. Try downloading the recording."))
  }
  function select(value: [number, number] | null) {
    audio.current?.pause()
    setRange(value)
    const pos = value?.[0] ?? 0
    if (audio.current) audio.current.currentTime = pos
    setTime(pos)
  }
  async function save() {
    setError("")
    setSaving(true)
    try {
      const pcm = await decodeAudio(blob)
      const wav = wavResult(
        range ? editSelection(pcm, start, end, 0, 0, 0) : pcm,
        name + ".wav",
      )
      if (range) replace(wav)
      else downloadResult(wav.value, wav.mime, wav.filename)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to export WAV.")
    } finally {
      setSaving(false)
    }
  }
  return (
    <article className="grid min-w-0 gap-3 p-3 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {title}
        <div className="flex flex-wrap items-center gap-1.5">
          {range ? (
            <>
              <Button
                size="sm"
                variant="outline"
                disabled={saving}
                onClick={() => select(null)}
              >
                Cancel trim
              </Button>
              <Button
                size="sm"
                disabled={saving || (start === 0 && end === duration)}
                onClick={() => void save()}
              >
                <Scissors />
                Apply trim
              </Button>
            </>
          ) : (
            <>
              {trimmed && (
                <Button size="sm" variant="ghost" onClick={() => replace()}>
                  <RotateCcw />
                  Restore original
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                disabled={!wave || saving}
                onClick={() => select([0, duration])}
              >
                <Scissors />
                Trim
              </Button>
              {!trimmed && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!wave || saving}
                  onClick={() => void save()}
                >
                  {saving ? "Converting…" : "Download WAV"}
                </Button>
              )}
              {actions}
            </>
          )}
        </div>
      </div>
      {url && (
        <audio
          hidden
          ref={audio}
          src={url}
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => seek(start)}
        />
      )}
      <div className="flex min-w-0 items-center gap-3 rounded-xl bg-muted/60 px-3 py-2 sm:gap-5 sm:px-4">
        <Button
          size="icon-lg"
          className="size-10 rounded-full"
          disabled={locked || !url}
          aria-label={(playing ? "Pause " : "Play ") + name}
          onClick={toggle}
        >
          {playing ? (
            <Pause fill="currentColor" />
          ) : (
            <Play fill="currentColor" />
          )}
        </Button>
        <div className="min-w-0 flex-1">
          <Timeline
            peaks={wave?.peaks}
            duration={duration}
            range={range}
            select={select}
            time={time}
            seek={seek}
          />
          <div className="flex justify-between text-xs tabular-nums text-muted-foreground">
            <span>{audioClock(time)}</span>
            <span>{audioClock(duration)}</span>
          </div>
        </div>
        <div className="hidden items-center gap-1 sm:flex">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={volume ? "Mute" : "Unmute"}
            onClick={() => {
              const v = volume ? 0 : 1
              setVolume(v)
              if (audio.current) audio.current.volume = v
            }}
          >
            {volume ? <Volume2 /> : <VolumeX />}
          </Button>
          <input
            type="range"
            aria-label="Volume"
            className="w-20 accent-primary"
            min="0"
            max="1"
            step=".01"
            value={volume}
            onChange={(e) => {
              const v = e.target.valueAsNumber
              setVolume(v)
              if (audio.current) audio.current.volume = v
            }}
          />
        </div>
      </div>
      {range && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs tabular-nums">
          <span>Start {audioClock(start)}</span>
          <span>End {audioClock(end)}</span>
          <strong>Selection {audioClock(end - start)}</strong>
          <span className="text-muted-foreground">
            Drag the handles to trim. Changes are saved as WAV.
          </span>
        </div>
      )}
      <MediaError error={error} />
    </article>
  )
}

function Timeline({
  peaks,
  duration,
  range,
  select,
  time,
  seek,
}: {
  peaks?: Float32Array
  duration: number
  range: [number, number] | null
  select: (r: [number, number]) => void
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
      ctx.fillStyle = "#fb5274"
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
  }, [peaks])
  return (
    <div className="relative my-1 h-16 rounded-md focus-within:ring-1 focus-within:ring-ring">
      <canvas
        ref={canvas}
        aria-label="Recording waveform"
        role="img"
        className="absolute inset-0 h-full w-full"
      />
      {!peaks && (
        <div className="absolute inset-x-0 top-1/2 h-1 rounded-full bg-muted-foreground/40" />
      )}
      <div
        className="pointer-events-none absolute inset-y-0 right-0 bg-muted/30"
        style={{ left: percent(time) }}
      />
      <div
        className="pointer-events-none absolute inset-y-0 w-0.5 rounded bg-foreground"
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
      {range && (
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
