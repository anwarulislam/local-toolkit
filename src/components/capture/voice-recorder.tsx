"use client"
import { useState, useEffect, useRef, type ReactNode } from "react"
import {
  AudioLines,
  Mic,
  MicOff,
  Pause,
  Play,
  Square,
  Download,
  Trash2,
  SlidersHorizontal,
  Timer,
  LockKeyhole,
} from "lucide-react"
import { BenchFrame } from "../bench-frame"
import { Button } from "../ui/button"
import { Switch } from "../ui/switch"
import { Input } from "../ui/input"
import { MenuSelect } from "../menu-select"
import { MediaError } from "../video/use-video"
import { downloadResult } from "../pdf/use-document"
import { useObjectUrl } from "../use-image-job"
import { audioClock, decodeAudio, wavBytes } from "@/core/engines/pcm"
import type { Result } from "@/core"
import { useCapture } from "./use-capture"
import { MicMeter } from "./preview"

type Take = { id: number; result: Result }
export function VoiceRecorder({
  id,
  modes,
}: {
  id: string
  modes: (locked: boolean) => ReactNode
}) {
  const [takes, setTakes] = useState<Take[]>([]),
    next = useRef(0),
    [device, setDevice] = useState(""),
    [devices, setDevices] = useState<MediaDeviceInfo[]>([]),
    [noise, setNoise] = useState(true),
    [echo, setEcho] = useState(true),
    [countdown, setCountdown] = useState(0),
    list = useRef<HTMLDivElement>(null),
    c = useCapture(
      {
        mode: "Voice",
        device,
        noiseSuppression: noise,
        echoCancellation: echo,
        countdown,
      },
      (result) => {
        const take = { id: ++next.current, result }
        setTakes((prev) => [take, ...prev])
      },
    ),
    active = c.phase !== "idle",
    locked = active || c.busy,
    paused = c.phase === "paused",
    status = paused
      ? "Paused"
      : active
        ? "Recording"
        : c.count
          ? "Starting in " + c.count
          : c.busy
            ? "Connecting…"
            : c.stream
              ? "Microphone on"
              : "Ready to record",
    [clock, fraction] = audioClock(active ? c.elapsed / 1000 : 0).split(".")
  useEffect(() => {
    const media = navigator.mediaDevices
    if (!media?.enumerateDevices) return
    let alive = true
    const refresh = () => {
      void media
        .enumerateDevices()
        .then((items) => {
          if (alive)
            setDevices(
              items.filter(
                (d) =>
                  d.kind === "audioinput" &&
                  d.deviceId &&
                  d.deviceId !== "default",
              ),
            )
        })
        .catch(() => {})
    }
    refresh()
    media.addEventListener("devicechange", refresh)
    return () => {
      alive = false
      media.removeEventListener("devicechange", refresh)
    }
  }, [c.stream])
  function silencePlayback() {
    list.current?.querySelectorAll("audio").forEach((a) => a.pause())
  }
  return (
    <BenchFrame id={id} status={status}>
      <div className="mx-auto grid max-w-5xl gap-4 p-3 sm:gap-5 sm:p-6 lg:py-9">
        {modes(locked)}
        <MediaError error={c.error} />
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_18rem]">
          <section
            aria-label="Recorder"
            className="flex min-h-80 min-w-0 flex-col items-center justify-center gap-4 overflow-hidden rounded-2xl bg-[#15151e] py-7 text-white [background-image:radial-gradient(ellipse_at_50%_55%,#33202f,transparent_72%)]"
          >
            <div className="flex items-center gap-2 text-sm font-medium text-zinc-200">
              <span
                className={`size-2 rounded-full ${paused ? "bg-amber-400" : active ? "bg-rose-500" : c.stream ? "bg-emerald-400" : "bg-zinc-400"}`}
              />
              {status}
            </div>
            <div
              role="timer"
              className="text-6xl font-medium tracking-tight tabular-nums sm:text-7xl"
            >
              {clock.padStart(5, "0")}
              <span className="text-[.62em] text-zinc-400">.{fraction}</span>
            </div>
            <MicMeter stream={c.stream} phase={c.phase} />
            <div className="flex h-12 items-center justify-center gap-3">
              {active ? (
                <Button
                  className="h-12 rounded-full bg-white/10 px-5 text-white hover:bg-white/20"
                  onClick={c.pause}
                >
                  {paused ? <Play /> : <Pause />}
                  {paused ? "Resume" : "Pause"}
                </Button>
              ) : null}
              {c.busy ? (
                <Button
                  variant="secondary"
                  className="h-12 rounded-full px-7"
                  onClick={c.reset}
                >
                  Cancel
                </Button>
              ) : (
                <Button
                  className="h-12 min-w-32 rounded-full bg-rose-600 px-7 text-base text-white shadow-[0_0_0_6px_#ff58751a] hover:bg-rose-700"
                  onClick={() => {
                    if (active) c.stop()
                    else {
                      silencePlayback()
                      void c.act("record")
                    }
                  }}
                >
                  {active ? (
                    <>
                      <Square fill="currentColor" />
                      Stop
                    </>
                  ) : (
                    <>
                      <Mic className="size-5" />
                      Record
                    </>
                  )}
                </Button>
              )}
            </div>
          </section>
          <section className="grid min-w-0 content-center gap-4 rounded-2xl border bg-card p-5 text-sm">
            <h2 className="flex items-center gap-2 font-semibold">
              <SlidersHorizontal size={17} />
              Recording settings
            </h2>
            <div className="grid min-w-0 gap-2">
              <label htmlFor="cap-dev">Microphone</label>
              <MenuSelect
                id="cap-dev"
                label="Microphone"
                disabled={locked}
                value={device || "default"}
                options={[
                  { value: "default", label: "System default" },
                  ...devices.map((d, i) => ({
                    value: d.deviceId,
                    label: d.label || "Microphone " + (i + 1),
                  })),
                ]}
                change={(v) => {
                  c.reset()
                  setDevice(v === "default" ? "" : v)
                }}
              />
              <Button
                variant="outline"
                disabled={locked}
                onClick={() => void c.act("preview")}
              >
                {c.stream ? (
                  <>
                    <MicOff />
                    Turn off
                  </>
                ) : (
                  <>
                    <Mic />
                    Test microphone
                  </>
                )}
              </Button>
            </div>
            <div className="grid gap-3 border-t pt-4">
              {(
                [
                  ["Noise suppression", noise, setNoise],
                  ["Echo cancellation", echo, setEcho],
                ] as const
              ).map(([label, value, set]) => (
                <label
                  key={label}
                  className="flex items-center justify-between"
                >
                  {label}
                  <Switch
                    disabled={locked}
                    checked={value}
                    onCheckedChange={(v) => {
                      c.reset()
                      set(v)
                    }}
                  />
                </label>
              ))}
            </div>
            <div className="flex items-center justify-between gap-1">
              <span className="flex items-center gap-1.5">
                <Timer size={15} />
                Countdown
              </span>
              <div
                role="group"
                aria-label="Countdown"
                className="flex rounded-lg bg-muted p-1"
              >
                {[0, 3, 5].map((n) => (
                  <Button
                    key={n}
                    size="xs"
                    variant="ghost"
                    className="aria-pressed:bg-background aria-pressed:shadow-sm"
                    disabled={locked}
                    aria-pressed={countdown === n}
                    onClick={() => setCountdown(n)}
                  >
                    {n ? n + "s" : "Off"}
                  </Button>
                ))}
              </div>
            </div>
          </section>
        </div>
        <section ref={list} className="min-w-0 rounded-2xl border bg-card">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <AudioLines size={18} />
              Recordings{" "}
              <span className="rounded-md bg-muted px-2 text-xs leading-5">
                {takes.length}
              </span>
            </h2>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <LockKeyhole size={13} />
              Download to keep before leaving this page.
            </p>
          </header>
          {takes.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              Your recordings will appear here.
            </div>
          ) : (
            takes.map((t) => (
              <Recording
                key={t.id}
                take={t}
                locked={locked}
                discard={() =>
                  setTakes((prev) => prev.filter((item) => item !== t))
                }
              />
            ))
          )}
        </section>
      </div>
    </BenchFrame>
  )
}
function Recording({
  take,
  discard,
  locked,
}: {
  take: Take
  discard: () => void
  locked: boolean
}) {
  const { result: r, id } = take,
    blob = r.value as Blob,
    url = useObjectUrl(blob),
    ext = r.filename.split(".").pop()!,
    initial = "Recording " + id,
    [name, setName] = useState(initial),
    [error, setError] = useState(""),
    [saving, setSaving] = useState(false),
    filename = name.trim().replace(/[\\/:*?"<>|]/g, "-") || initial
  async function wav() {
    setSaving(true)
    setError("")
    try {
      const pcm = await decodeAudio(blob)
      downloadResult(
        new Blob([wavBytes(pcm, "16-bit")], { type: "audio/wav" }),
        "audio/wav",
        filename + ".wav",
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not convert recording.")
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="grid min-w-0 gap-3 border-b p-4 last:border-0">
      <div className="flex flex-wrap items-center gap-3">
        <Input
          className="w-44 max-w-full"
          aria-label={"Rename " + initial}
          value={name}
          maxLength={120}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => setName(filename)}
        />
        <span className="text-xs text-muted-foreground">
          {audioClock(Number(r.metrics?.Duration || 0))} ·{" "}
          {(blob.size / 1024).toFixed(1)} KB
        </span>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            onClick={() => downloadResult(blob, r.mime, filename + "." + ext)}
          >
            <Download />
            Download {ext.toUpperCase()}
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={saving}
            onClick={() => void wav()}
          >
            {saving ? "Converting…" : "Download WAV"}
          </Button>
          <Button
            size="icon"
            variant="ghost"
            aria-label="Discard"
            title="Discard"
            onClick={discard}
          >
            <Trash2 />
          </Button>
        </div>
      </div>
      {url && (
        <audio
          className="h-10 w-full"
          aria-label={filename}
          controls={!locked}
          src={url}
          preload="metadata"
        />
      )}
      <MediaError error={error} />
    </div>
  )
}
