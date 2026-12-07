"use client"
import { useEffect, useState, useRef, useCallback } from "react"
import { type PCM, decodeAudio } from "@/core/engines/pcm"
import { useLocalFile } from "../use-local-file"
export function useDecodedAudio(id: string, accept: string) {
  const state = useLocalFile(id, accept),
    { file } = state,
    [reply, R] = useState<{ file: File; a?: PCM; error?: string } | null>(null)
  useEffect(() => {
    if (!file) return
    let active = true
    decodeAudio(file)
      .then((a) => {
        if (active) R({ file, a })
      })
      .catch((e) => {
        if (active)
          R({
            file,
            error: e instanceof Error ? e.message : "Could not open audio.",
          })
      })
    return () => {
      active = false
    }
  }, [file])
  return {
    ...state,
    a: reply?.file === file ? reply?.a : undefined,
    error: reply?.file === file ? reply?.error : undefined,
  }
}
export function useAudioPlayer() {
  const el = useRef<HTMLAudioElement | null>(null),
    [playing, P] = useState(""),
    [error, E] = useState("")
  const stop = useCallback(() => {
    if (el.current) {
      el.current.pause()
      el.current.onended = null
      el.current.onerror = null
      el.current.removeAttribute("src")
      el.current.load()
      el.current = null
    }
    P("")
  }, [])
  useEffect(() => stop, [stop])
  async function play(key: string, url: string) {
    const current = el.current?.dataset.key
    stop()
    E("")
    if (current === key || !url) return
    const a = new Audio(url)
    a.dataset.key = key
    el.current = a
    a.onended = () => {
      if (el.current === a) stop()
    }
    a.onerror = () => {
      if (el.current === a) {
        stop()
        E("Audio playback is unavailable.")
      }
    }
    try {
      await a.play()
      if (el.current === a) P(key)
    } catch {
      if (el.current === a) {
        stop()
        E("Audio playback could not start.")
      }
    }
  }
  return { playing, play, stop, error }
}
