"use client"
import { useState, useEffect, type ReactNode } from "react"
import {
  Mic,
  MicOff,
  Pause,
  Play,
  Square,
  SlidersHorizontal,
  Timer,
} from "lucide-react"
import { BenchFrame } from "../bench-frame"
import { Button } from "../ui/button"
import { Switch } from "../ui/switch"
import { MenuSelect } from "../menu-select"
import { MediaError } from "../video/use-video"
import { audioClock } from "@/core/engines/pcm"
import { useCapture } from "./use-capture"
import { MicMeter } from "./preview"

import { useTakes, Takes } from "./takes"
export function VoiceRecorder({
  id,
  modes,
}: {
  id: string
  modes: (locked: boolean) => ReactNode
}) {
  const takes = useTakes(),
    [device, setDevice] = useState(""),
    [devices, setDevices] = useState<MediaDeviceInfo[]>([]),
    [noise, setNoise] = useState(true),
    [echo, setEcho] = useState(true),
    [countdown, setCountdown] = useState(0),
    c = useCapture(
      {
        mode: "Voice",
        device,
        noiseSuppression: noise,
        echoCancellation: echo,
        countdown,
      },
      takes.add,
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
  return (
    <BenchFrame id={id} status={status}>
      <div className="@container grid grid-cols-1 gap-4 p-3 sm:gap-5 sm:p-6">
        {modes(locked)}
        <MediaError error={c.error} />
        <div className="grid gap-4 @2xl:grid-cols-[minmax(0,1fr)_clamp(18rem,24%,23rem)]">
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
                      takes.pause()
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
        <Takes takes={takes} mode="Voice" locked={locked} />
      </div>
    </BenchFrame>
  )
}
