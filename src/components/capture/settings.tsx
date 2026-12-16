import { useState, useEffect } from "react"
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  SlidersHorizontal,
  Timer,
  MonitorUp,
} from "lucide-react"
import { Button } from "../ui/button"
import { Switch } from "../ui/switch"
import { MenuSelect } from "../menu-select"

type Settings = {
  device: string
  camera: string
  microphone: boolean
  system: boolean
  mirror: boolean
  noiseSuppression: boolean
  echoCancellation: boolean
  countdown: number
}
export function CaptureSettings({
  mode,
  stream,
  locked,
  settings,
  set,
  preview,
}: {
  mode: string
  stream: MediaStream | null
  locked: boolean
  settings: Settings
  set: (patch: Partial<Settings>, restart?: boolean) => void
  preview: () => void
}) {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]),
    voice = mode === "Voice",
    screen = mode === "Screen",
    photo = mode === "Photo",
    Source = voice ? Mic : Video,
    Off = voice ? MicOff : VideoOff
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
              items.filter((d) => d.deviceId && d.deviceId !== "default"),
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
  }, [stream])
  function device(key: "camera" | "device") {
    const camera = key === "camera",
      label = camera ? "Camera" : "Microphone"
    return (
      <div className="grid min-w-0 gap-2">
        <label htmlFor={"capture-" + key}>{label}</label>
        <MenuSelect
          id={"capture-" + key}
          label={label}
          disabled={locked}
          value={settings[key] || "default"}
          options={[
            { value: "default", label: "System default" },
            ...devices
              .filter((d) => d.kind === (camera ? "videoinput" : "audioinput"))
              .map((d, i) => ({
                value: d.deviceId,
                label: d.label || label + " " + (i + 1),
              })),
          ]}
          change={(value) =>
            set({ [key]: value === "default" ? "" : value }, true)
          }
        />
      </div>
    )
  }
  function toggle(
    key:
      | "noiseSuppression"
      | "echoCancellation"
      | "microphone"
      | "system"
      | "mirror",
    label: string,
  ) {
    return (
      <label className="flex items-center justify-between gap-2">
        {label}
        <Switch
          disabled={locked}
          checked={settings[key]}
          onCheckedChange={(v) => set({ [key]: v }, key !== "mirror")}
        />
      </label>
    )
  }
  return (
    <section className="grid min-w-0 grid-cols-1 content-center gap-4 rounded-2xl border bg-card p-5 text-sm">
      <h2 className="flex items-center gap-2 font-semibold">
        <SlidersHorizontal size={17} />
        {photo ? "Photo" : "Recording"} settings
      </h2>
      {screen ? (
        <div className="flex items-start gap-2 rounded-lg bg-muted p-3 text-xs leading-5 text-muted-foreground">
          <MonitorUp className="mt-0.5 size-4 shrink-0" />
          To capture tab or system audio, enable audio in the browser’s sharing
          dialog if available.
        </div>
      ) : (
        <div className="grid min-w-0 gap-2">
          {device(voice ? "device" : "camera")}
          <Button variant="outline" disabled={locked} onClick={preview}>
            {stream ? (
              <>
                <Off />
                Turn off
              </>
            ) : (
              <>
                <Source />
                {voice ? "Test microphone" : "Start camera"}
              </>
            )}
          </Button>
        </div>
      )}
      <div className="grid min-w-0 gap-4 border-t pt-4">
        {voice ? (
          <>
            {toggle("noiseSuppression", "Noise suppression")}
            {toggle("echoCancellation", "Echo cancellation")}
          </>
        ) : (
          <>
            {screen
              ? toggle("system", "Include tab/system audio")
              : toggle("mirror", photo ? "Mirror photo" : "Mirror preview")}
            {!photo &&
              toggle(
                "microphone",
                screen ? "Include microphone" : "Record microphone",
              )}
            {!photo && settings.microphone && device("device")}
          </>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-1 border-t pt-4">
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
              aria-pressed={settings.countdown === n}
              onClick={() => set({ countdown: n })}
            >
              {n ? n + "s" : "Off"}
            </Button>
          ))}
        </div>
      </div>
    </section>
  )
}
