import { useRef, useState } from "react"
import { Download, Pause, Play } from "lucide-react"
import type { Conversion } from "@/core/conversion-worker"
import { audioClock } from "@/core/engines/pcm"
import { useObjectUrl } from "../use-image-job"
import { fileSize } from "../library-views"
import { Button } from "../ui/button"
import { downloadResult } from "../pdf/use-document"
import { Timeline } from "./timeline"

function Playback({
  src,
  info,
  children,
}: {
  src: Blob
  info: Conversion["output"]
  children: React.ReactNode
}) {
  const url = useObjectUrl(src),
    ref = useRef<HTMLAudioElement>(null)
  const [time, setTime] = useState(0),
    [playing, setPlaying] = useState(false),
    [error, setError] = useState(false)
  const { duration, peaks, rate, channels } = info
  return (
    <>
      <audio
        ref={ref}
        src={url || undefined}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onError={() => setError(true)}
      />
      <p className="text-sm text-slate-300">
        {rate / 1000} kHz ·{" "}
        {channels === 1
          ? "Mono"
          : channels === 2
            ? "Stereo"
            : channels + " channels"}{" "}
        · {fileSize(src.size)}
      </p>
      <div className="my-3 w-full max-w-5xl">
        <Timeline
          peaks={peaks}
          color="#67e8d4"
          time={time}
          duration={duration}
          seek={(value) => {
            if (ref.current) {
              ref.current.currentTime = value
              setTime(value)
            }
          }}
        />
        <div className="mt-2 flex justify-between text-xs text-slate-300 tabular-nums">
          <span>{audioClock(time)}</span>
          <span>{audioClock(duration)}</span>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        {error ? (
          <span role="alert" className="text-sm">
            This browser can’t preview this file.
          </span>
        ) : (
          <Button
            size="icon-lg"
            disabled={!url}
            className="size-11 rounded-full bg-white text-slate-950 hover:bg-slate-200"
            aria-label={playing ? "Pause" : "Play"}
            onClick={() => {
              const audio = ref.current
              if (!audio) return
              if (playing) audio.pause()
              else void audio.play().catch(() => setError(true))
            }}
          >
            {playing ? <Pause /> : <Play />}
          </Button>
        )}
        {children}
      </div>
    </>
  )
}

export function ConverterPlayer({
  file,
  result,
  name,
  format,
}: {
  file: File
  result: Conversion
  name: string
  format: string
}) {
  const [original, setOriginal] = useState(false)
  return (
    <>
      <div className="mb-4 flex gap-1 rounded-full bg-black/25 p-1">
        {["Original", "Converted"].map((label, i) => (
          <Button
            key={label}
            size="sm"
            variant="ghost"
            aria-pressed={original === (i === 0)}
            className="rounded-full px-4 hover:bg-white/10 hover:text-white aria-pressed:bg-white/15"
            onClick={() => setOriginal(i === 0)}
          >
            {label}
          </Button>
        ))}
      </div>
      <h2
        className="mb-1 w-full truncate text-xl font-semibold"
        title={original ? file.name : name}
      >
        {original ? file.name : name}
      </h2>
      <Playback
        key={file.name + file.lastModified + String(original)}
        src={original ? file : result.blob}
        info={original ? result.original : result.output}
      >
        <Button
          className="h-11 rounded-full bg-teal-300 px-6 text-base font-semibold text-slate-950 hover:bg-teal-200"
          onClick={() => downloadResult(result.blob, result.blob.type, name)}
        >
          <Download />
          Save {format}
        </Button>
      </Playback>
    </>
  )
}
