"use client"
import { useState, useRef, useEffect, useCallback } from "react"
import {
  requestCapture,
  recordingSession,
  capturePhoto,
  type CaptureSource,
} from "@/core/engines/capture"
import type { Options, Result } from "@/core/types"
export function useCapture(o: Options, onTake: (result: Result) => void) {
  const source = useRef<CaptureSource | null>(null),
    session = useRef<ReturnType<typeof recordingSession> | null>(null),
    serial = useRef(0),
    pending = useRef(false),
    [stream, Stream] = useState<MediaStream | null>(null),
    [phase, P] = useState<"idle" | "recording" | "paused">("idle"),
    [busy, B] = useState(false),
    [error, E] = useState(""),
    [elapsed, T] = useState(0),
    [count, C] = useState(0)
  const release = useCallback(() => {
    serial.current++
    session.current?.stop()
    session.current = null
    source.current?.close()
    source.current = null
    pending.current = false
  }, [])
  useEffect(() => release, [release])
  const reset = () => {
    release()
    Stream(null)
    P("idle")
    B(false)
    C(0)
  }
  useEffect(() => {
    if (phase !== "recording") return
    const timer = setInterval(() => {
      if (session.current) T(session.current.elapsed())
    }, 100)
    return () => clearInterval(timer)
  }, [phase])
  async function acquire(token: number) {
    if (source.current) return source.current
    const s = await requestCapture(o)
    if (serial.current !== token) {
      s.close()
      throw new Error("Capture was cancelled.")
    }
    source.current = s
    // MediaRecorder handles interruptions once recording has started.
    const ended = () => {
      if (source.current !== s || session.current) return
      reset()
      E("Capture ended before recording started.")
    }
    for (const track of s.stream.getTracks())
      track.addEventListener("ended", ended, { once: true })
    Stream(s.stream)
    return s
  }
  async function act(kind: "preview" | "record" | "photo") {
    if (pending.current || session.current) return
    if (kind === "preview" && source.current) {
      reset()
      return
    }
    pending.current = true
    B(true)
    E("")
    const token = serial.current
    try {
      const previewing = !!source.current
      const src = await acquire(token)
      if (token !== serial.current) return
      if (src.stream.getTracks().some((t) => t.readyState === "ended"))
        throw new Error("The capture source is no longer available.")
      if (kind === "preview") return
      const delay = Number(o.countdown || 0)
      for (let n = delay; n > 0; n--) {
        if (token !== serial.current) return
        C(n)
        await new Promise((r) => setTimeout(r, 1000))
      }
      if (token !== serial.current) return
      if (kind === "photo") {
        const photo = await capturePhoto(src, !!o.mirror)
        if (token === serial.current) onTake(photo)
        return
      }
      if (src.stream.getTracks().some((t) => t.readyState === "ended"))
        throw new Error("Capture ended before recording started.")
      const s = recordingSession(src, String(o.mode))
      session.current = s
      P("recording")
      T(0)
      void s.finished
        .then((r) => {
          if (token === serial.current) {
            onTake(r)
            T(Number(r.metrics?.Duration || 0) * 1000)
          }
        })
        .catch((e) => {
          if (token === serial.current)
            E(e instanceof Error ? e.message : "Recording failed.")
        })
        .finally(() => {
          if (token === serial.current) {
            session.current = null
            P("idle")
            if (
              o.mode === "Screen" ||
              (o.mode === "Voice" && !previewing) ||
              src.stream.getTracks().some((t) => t.readyState === "ended")
            ) {
              src.close()
              source.current = null
              Stream(null)
            }
          }
        })
    } catch (e) {
      if (token === serial.current) {
        E(e instanceof Error ? e.message : "Capture was unavailable.")
        source.current?.close()
        source.current = null
        Stream(null)
      }
    } finally {
      if (token === serial.current) {
        pending.current = false
        B(false)
        C(0)
      }
    }
  }
  return {
    act,
    reset,
    stream,
    phase,
    busy,
    error,
    elapsed,
    count,
    stop: () => session.current?.stop(),
    pause: () => {
      if (phase === "recording") {
        session.current?.pause()
        T(session.current?.elapsed() ?? 0)
        P("paused")
      } else {
        session.current?.resume()
        P("recording")
      }
    },
  }
}
