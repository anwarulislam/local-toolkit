"use client"
import { useState } from "react"
import Link from "next/link"
import { BenchFrame } from "../bench-frame"
import { Button, buttonVariants } from "../ui/button"
import { Card } from "../ui/card"
import { Checkbox } from "../ui/checkbox"
import { Field, FieldLabel } from "../ui/field"
import { VoiceRecorder } from "./voice-recorder"
import { MediaError } from "../video/use-video"
import { downloadResult } from "../pdf/use-document"
import { useObjectUrl } from "../use-image-job"
import { useCapture } from "./use-capture"
import { CapturePreview } from "./preview"
import { captureModes, captureIds } from "@/core/engines/capture-specs"
import { audioClock } from "@/core/engines/pcm"
import type { Result } from "@/core"
export function CapturePage({ id }: { id: string }) {
  if (id === "voice-recorder")
    return (
      <VoiceRecorder
        id={id}
        modes={(locked) => <CaptureModes mode="Voice" locked={locked} />}
      />
    )
  return <CameraCapture id={id} />
}
function CameraCapture({ id }: { id: string }) {
  const mode = captureModes[captureIds.indexOf(id)],
    photo = mode === "Photo",
    screen = mode === "Screen",
    [microphone, M] = useState(true),
    [system, S] = useState(true),
    [mirror, F] = useState(true),
    [tip, H] = useState(true),
    c = useCapture({ mode, microphone, system, mirror }),
    active = c.phase !== "idle",
    locked = active || c.busy,
    r = c.result,
    blob = r?.value as Blob | undefined,
    url = useObjectUrl(blob),
    size = blob ? (blob.size / 1024).toFixed(1) + " KB" : "",
    time = audioClock(c.elapsed / 1000),
    save = (r: Result) => downloadResult(r.value, r.mime, r.filename)
  function toggle(
    label: string,
    v: boolean,
    set: (v: boolean) => void,
    restart = false,
  ) {
    return (
      <Field orientation="horizontal">
        <Checkbox
          id={label}
          checked={v}
          disabled={locked}
          onCheckedChange={(b) => {
            if (restart && c.stream) c.reset()
            set(!!b)
          }}
        />
        <FieldLabel htmlFor={label}>{label}</FieldLabel>
      </Field>
    )
  }
  return (
    <BenchFrame
      id={id}
      status={
        active
          ? (c.phase === "paused" ? "Paused " : "Recording ") + time
          : r
            ? "Recorded " + time + " · " + size
            : c.stream
              ? "Ready"
              : "Nothing is captured until you start"
      }
      commands={
        active ? (
          <>
            <Button size="sm" variant="outline" onClick={c.pause}>
              {c.phase === "paused" ? "Resume" : "Pause"}
            </Button>
            <Button size="sm" onClick={c.stop}>
              Stop
            </Button>
          </>
        ) : (
          <Button
            size="sm"
            disabled={c.busy}
            onClick={() => void c.act(photo ? "photo" : "record")}
          >
            {photo ? "Take photo" : "Record"}
          </Button>
        )
      }
    >
      <div className="audio-workspace capture-workspace">
        {screen && tip && (
          <div className="capture-note">
            <small>
              Choose a screen, window or tab to record. Download the recording
              before closing this page.
            </small>
            <Button
              size="icon-xs"
              aria-label="Dismiss tip"
              variant="ghost"
              onClick={() => H(false)}
            >
              ×
            </Button>
          </div>
        )}
        <MediaError error={c.error} />
        <Card className="audio-card">
          <CaptureModes mode={mode} locked={locked} />
          <div className="capture-options">
            {screen ? (
              <>
                {toggle("Include tab/system audio", system, S)}
                {toggle("Include microphone", microphone, M)}
              </>
            ) : (
              <>
                {!photo && toggle("Record microphone", microphone, M, true)}
                {toggle("Mirror preview", mirror, F)}
              </>
            )}
            {!screen && !active && (
              <Button
                size="sm"
                variant="outline"
                disabled={c.busy}
                onClick={() => void c.act("preview")}
              >
                {c.stream ? "Turn off" : "Start camera"}{" "}
              </Button>
            )}
          </div>
          <div className="capture-pipeline">
            <CapturePreview stream={c.stream} mirror={!screen && mirror} />
            {!c.stream && (
              <p>
                {screen
                  ? "Press Record, then choose a screen, window or tab"
                  : "Camera is off"}
              </p>
            )}
            {active && <b>● {time}</b>}
            {c.count > 0 && <strong className="countdown">{c.count}</strong>}
          </div>
        </Card>
        {r && url && (
          <Card className="audio-card">
            <strong>Recording · {size}</strong>
            <video controls playsInline src={url} />
            <header>
              <Button size="sm" onClick={() => save(r)}>
                Download {r.filename.split(".").pop()!.toUpperCase()}
              </Button>
              <Button size="sm" variant="ghost" onClick={c.discard}>
                Discard
              </Button>
            </header>
          </Card>
        )}
        {c.photos.length > 0 && (
          <Card className="audio-card">
            <strong>Photos ({c.photos.length})</strong>
            <div className="gif-grid">
              {c.photos.map((p, i) => (
                <Photo
                  key={p.filename + i}
                  r={p}
                  del={() => c.removePhoto(i)}
                />
              ))}
            </div>
          </Card>
        )}
        <small>
          Recordings stay in this tab. Download what you want to keep before
          closing it.
        </small>
      </div>
    </BenchFrame>
  )
}
function Photo({ r, del }: { r: Result; del: () => void }) {
  const url = useObjectUrl(r.value as Blob)
  return (
    <div className="camera-photo">
      {url && <img src={url} alt="Captured photo" />}
      <Button
        size="xs"
        onClick={() => downloadResult(r.value, r.mime, r.filename)}
      >
        PNG
      </Button>
      <Button variant="ghost" size="xs" onClick={del}>
        Discard
      </Button>
    </div>
  )
}

function CaptureModes({ mode, locked }: { mode: string; locked: boolean }) {
  return (
    <nav className="capture-modes" aria-label="Capture modes">
      {captureModes.map((m, i) =>
        locked ? (
          <Button variant={mode === m ? "secondary" : "ghost"} disabled key={m}>
            {m}
          </Button>
        ) : (
          <Link
            key={m}
            aria-current={mode === m ? "page" : undefined}
            className={buttonVariants({
              variant: mode === m ? "secondary" : "ghost",
            })}
            href={"/tools/" + captureIds[i] + "/"}
          >
            {m}
          </Link>
        ),
      )}
    </nav>
  )
}
