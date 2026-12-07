"use client"
import { useCallback, useEffect, useRef, useState } from "react"
import { Video, VideoOff } from "lucide-react"
import { BenchFrame } from "../bench-frame"
import { FilePicker, Shortcut } from "../file-picker"
import { CopyButton } from "../copy-button"
import { Button } from "../ui/button"
import { Card, CardContent, CardTitle, CardHeader } from "../ui/card"
import { Alert, AlertDescription } from "../ui/alert"
import { pageHandoff } from "@/core/handoff"
import { describeTool } from "@/core/manifest"
import { rememberFile } from "../use-library"
import type { Scanned } from "@/core/engines/qr-scan"
export function ScanPage() {
  const id = "qr-scanner",
    spec = describeTool(id),
    [rows, setRows] = useState<Scanned[]>([]),
    [error, setError] = useState(""),
    [jobs, pending] = useState(0),
    [camera, setCamera] = useState(false),
    [stream, setStream] = useState<MediaStream | null>(null),
    video = useRef<HTMLVideoElement>(null),
    workers = useRef(new Set<Worker>())
  const scan = useCallback((files: File[]) => {
    if (!files.length) return
    const worker = new Worker(new URL("../../core/worker.ts", import.meta.url))
    workers.current.add(worker)
    pending((n) => n + 1)
    setError("")
    const finish = () => {
      worker.terminate()
      workers.current.delete(worker)
      pending((n) => Math.max(0, n - 1))
    }
    worker.onerror = () => {
      finish()
      setError("Could not start the scanner.")
    }
    worker.onmessage = ({ data }) => {
      finish()
      if (data.ok) {
        const items = JSON.parse(data.result.value) as Scanned[]
        setRows((prev) => [...items.filter((i) => i.text), ...prev])
        setError(
          items
            .filter((i) => i.error)
            .map((i) => i.error)
            .join(" "),
        )
      } else setError(data.error)
    }
    for (const f of files) void rememberFile(f, id)
    worker.postMessage({ id, input: files, options: {} })
  }, [])
  useEffect(() => {
    const w = workers.current,
      take = () => scan(pageHandoff.take(id)),
      paste = (e: ClipboardEvent) => {
        if (
          !document.querySelector("[role=dialog]") &&
          e.clipboardData?.files.length
        ) {
          e.preventDefault()
          scan(Array.from(e.clipboardData.files))
        }
      },
      frame = requestAnimationFrame(take)
    window.addEventListener("local-toolkit-open-files", take)
    document.addEventListener("paste", paste)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("local-toolkit-open-files", take)
      document.removeEventListener("paste", paste)
      for (const worker of w) worker.terminate()
      w.clear()
    }
  }, [scan])
  useEffect(() => {
    if (!camera) return
    let active = true,
      media: MediaStream | undefined
    setError("")
    ;(async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia)
          throw new Error(
            "Camera access requires a secure connection and a supported browser.",
          )
        media = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        })
        if (!active) {
          media.getTracks().forEach((t) => t.stop())
          return
        }
        setStream(media)
      } catch (e) {
        if (active) {
          setError(
            e instanceof Error ? e.message : "Camera access is unavailable.",
          )
          setCamera(false)
        }
      }
    })()
    return () => {
      active = false
      media?.getTracks().forEach((t) => t.stop())
      setStream(null)
    }
  }, [camera])
  useEffect(() => {
    const v = video.current
    if (!stream || !v) return
    v.srcObject = stream
    void v.play().catch(() => {})
    let stopped = false,
      timer: ReturnType<typeof setTimeout> | undefined,
      last = ""
    const canvas = document.createElement("canvas"),
      c = canvas.getContext("2d", { willReadFrequently: true })
    async function next() {
      if (stopped) return
      try {
        if (v && v.readyState >= 2 && c && v.videoWidth) {
          const ratio = Math.min(1, 720 / v.videoWidth)
          canvas.width = Math.round(v.videoWidth * ratio)
          canvas.height = Math.round(v.videoHeight * ratio)
          c.drawImage(v, 0, 0, canvas.width, canvas.height)
          const { readQrFrame, describeCode } =
            await import("@/core/engines/qr-scan")
          if (stopped) return
          const text = readQrFrame(
            c.getImageData(0, 0, canvas.width, canvas.height),
          )
          if (text && last !== text) {
            last = text
            setRows((prev) => [
              { source: "Camera", text, kind: describeCode(text) },
              ...prev,
            ])
          }
        }
      } catch {
        if (!stopped) setError("Unable to scan the video frame.")
      }
      if (!stopped) timer = setTimeout(() => void next(), 280)
    }
    void next()
    return () => {
      stopped = true
      clearTimeout(timer)
      v.srcObject = null
    }
  }, [stream])
  return (
    <BenchFrame
      id={id}
      status={
        error ||
        (jobs
          ? "Scanning…"
          : rows.length
            ? rows.length +
              " code" +
              (rows.length === 1 ? "" : "s") +
              " scanned"
            : "Drop, paste or point a camera at a QR code")
      }
      commands={
        <Button
          size="sm"
          variant="outline"
          onClick={() => setCamera((v) => !v)}
        >
          {camera ? <VideoOff /> : <Video />}
          {camera ? "Stop camera" : "Use camera"}
        </Button>
      }
    >
      <div className="business-board">
        <Card className="p-4">
          {camera ? (
            <video
              ref={video}
              autoPlay
              playsInline
              muted
              aria-label="Camera preview"
              className="w-full rounded-md"
            />
          ) : (
            <FilePicker
              label="Open QR images"
              title="Drop a QR image"
              description="Scan screenshots or photos. Images and camera frames stay on this device."
              accept={spec.accept}
              multiple
              image
              onFiles={scan}
            >
              <small>
                or paste <Shortcut letter="V" />
              </small>
            </FilePicker>
          )}
          {error && (
            <Alert>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </Card>
        <div className="grid content-start gap-3">
          {rows.length ? (
            rows.map((r, i) => (
              <Card key={i}>
                <CardHeader>
                  <CardTitle>
                    {r.kind} · {r.source}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <pre className="whitespace-pre-wrap break-all">{r.text}</pre>
                  <CopyButton label="Copy scanned content" text={r.text!} />
                  {/^https?:\/\//i.test(r.text!) && (
                    <a
                      className="underline"
                      href={r.text}
                      target="_blank"
                      rel="noreferrer noopener"
                    >
                      Open link
                    </a>
                  )}
                </CardContent>
              </Card>
            ))
          ) : (
            <Card>
              <CardContent>Results appear here.</CardContent>
            </Card>
          )}
        </div>
      </div>
    </BenchFrame>
  )
}
