"use client"
import { useState } from "react"
import Link from "next/link"
import {
  Camera,
  Mic,
  MonitorUp,
  Video,
  Pause,
  Play,
  Square,
} from "lucide-react"
import { BenchFrame } from "../bench-frame"
import { Button, buttonVariants } from "../ui/button"
import { MediaError } from "../video/use-video"
import { captureModes, captureIds } from "@/core/engines/capture-specs"
import { audioClock } from "@/core/engines/pcm"
import { useCapture } from "./use-capture"
import { CapturePreview, MicMeter } from "./preview"
import { useTakes, Takes } from "./takes"
import { CaptureSettings } from "./settings"

const icons = [MonitorUp, Video, Mic, Camera]
export function CapturePage({ id }: { id: string }) {
  return <Studio key={id} id={id} />
}

function Studio({ id }: { id: string }) {
  const index = captureIds.indexOf(id),
    mode = captureModes[index],
    Icon = icons[index],
    voice = mode === "Voice",
    photo = mode === "Photo",
    screen = mode === "Screen",
    takes = useTakes(),
    [settings, setSettings] = useState({
      device: "",
      camera: "",
      microphone: true,
      system: true,
      mirror: true,
      noiseSuppression: true,
      echoCancellation: true,
      countdown: photo ? 3 : 0,
    }),
    c = useCapture({ mode, ...settings }, takes.add),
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
              ? voice
                ? "Microphone on"
                : "Camera on"
              : photo
                ? "Ready for photo"
                : "Ready to record",
    time = audioClock(active ? c.elapsed / 1000 : 0),
    [clock, fraction] = time.split(".")
  const indicator = (
    <div className="flex items-center gap-2 text-sm font-medium text-zinc-200">
      <span
        className={`size-2 rounded-full ${paused ? "bg-amber-400" : active ? "bg-rose-500" : c.stream ? "bg-emerald-400" : "bg-zinc-400"}`}
      />
      {status}
    </div>
  )
  const controls = (
    <div className="flex h-12 items-center justify-center gap-3">
      {active && (
        <Button
          className="h-12 rounded-full bg-white/10 px-5 text-white hover:bg-white/20"
          onClick={c.pause}
        >
          {paused ? <Play /> : <Pause />}
          {paused ? "Resume" : "Pause"}
        </Button>
      )}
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
              void c.act(photo ? "photo" : "record")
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
              <Icon className="size-5" />
              {photo ? "Take photo" : "Record"}
            </>
          )}
        </Button>
      )}
    </div>
  )
  return (
    <BenchFrame id={id} status={status}>
      <div className="@container grid grid-cols-1 gap-4 p-3 sm:gap-5 sm:p-6">
        <nav
          className="grid w-full grid-cols-4 gap-1 rounded-xl border bg-card p-1 @lg:flex @lg:w-fit"
          aria-label="Capture modes"
        >
          {captureModes.map((m, i) => {
            const ModeIcon = icons[i],
              content = (
                <>
                  <ModeIcon className="hidden size-4 @lg:block" />
                  {m}
                </>
              ),
              variant = mode === m ? "secondary" : "ghost",
              className = "min-w-0 px-1 text-xs @lg:px-4 @lg:text-sm"
            return locked ? (
              <Button className={className} variant={variant} disabled key={m}>
                {content}
              </Button>
            ) : (
              <Link
                key={m}
                aria-current={mode === m ? "page" : undefined}
                className={buttonVariants({ variant, className })}
                href={"/tools/" + captureIds[i] + "/"}
              >
                {content}
              </Link>
            )
          })}
        </nav>
        <MediaError error={c.error} />
        <div className="grid gap-4 @2xl:grid-cols-[minmax(0,1fr)_clamp(18rem,24%,23rem)]">
          {voice ? (
            <section
              aria-label="Recorder"
              className="flex min-h-80 min-w-0 flex-col items-center justify-center gap-4 overflow-hidden rounded-2xl bg-[#15151e] py-7 text-white [background-image:radial-gradient(ellipse_at_50%_55%,#33202f,transparent_72%)]"
            >
              {indicator}
              <div
                role="timer"
                className="text-6xl font-medium tracking-tight tabular-nums sm:text-7xl"
              >
                {clock.padStart(5, "0")}
                <span className="text-[.62em] text-zinc-400">.{fraction}</span>
              </div>
              <MicMeter stream={c.stream} phase={c.phase} />
              {controls}
            </section>
          ) : (
            <section
              aria-label="Capture studio"
              className="flex min-w-0 flex-col overflow-hidden rounded-2xl bg-[#15151e] text-white"
            >
              <div className="relative grid min-h-[clamp(15rem,41cqw,54vh)] flex-1 place-items-center bg-black/30">
                <CapturePreview
                  stream={c.stream}
                  mirror={!screen && settings.mirror}
                />
                {!c.stream && (
                  <div className="capture-viewfinder absolute inset-0 flex flex-col items-center justify-center gap-3 px-5 text-center">
                    <div className="mb-1 rounded-2xl border border-white/10 bg-white/5 p-4 text-rose-300 shadow-lg">
                      <Icon size={36} strokeWidth={1.5} />
                    </div>
                    <h2 className="text-xl font-semibold tracking-tight">
                      {screen
                        ? "Share your screen"
                        : photo
                          ? "Take a photo"
                          : "Record with your webcam"}
                    </h2>
                    <p className="max-w-xs text-sm text-zinc-400">
                      {screen
                        ? "Choose a tab, window, or entire screen when you press Record."
                        : "Start the camera to check your framing."}
                    </p>
                  </div>
                )}
                {c.stream && (
                  <div className="absolute top-3 left-3 flex items-center gap-3 rounded-lg bg-black/70 px-3 py-1.5">
                    {indicator}
                    {active && (
                      <span role="timer" className="text-sm tabular-nums">
                        {time}
                      </span>
                    )}
                  </div>
                )}
                {c.count > 0 && (
                  <strong className="absolute rounded-full bg-black/60 p-6 text-6xl tabular-nums">
                    {c.count}
                  </strong>
                )}
              </div>
              <div className="border-t border-white/10 py-5">{controls}</div>
            </section>
          )}
          <CaptureSettings
            mode={mode}
            stream={c.stream}
            locked={locked}
            settings={settings}
            set={(patch, restart) => {
              if (restart) c.reset()
              setSettings((prev) => ({ ...prev, ...patch }))
            }}
            preview={() => void c.act("preview")}
          />
        </div>
        <Takes takes={takes} mode={mode} locked={locked} />
      </div>
    </BenchFrame>
  )
}
