"use client"
import { useState, useRef, useEffect } from "react"
import { pageHandoff } from "@/core/handoff"
import { consumeReopenHint } from "@/core/reopen"
import { rememberFile } from "../use-library"
export function useTextSource(
  id: string,
  change: (s: string) => void,
  receiveHandoff = true,
) {
  const sequence = useRef(0),
    changeRef = useRef(change),
    [notice, setNotice] = useState("")
  changeRef.current = change
  async function load(f?: File) {
    if (!f) return
    const ticket = ++sequence.current
    try {
      if (f.size > 8_000_000)
        throw new Error("Choose a file smaller than 8 MB.")
      const s = await f.text()
      if (ticket !== sequence.current) return
      changeRef.current(s)
      setNotice("")
      void rememberFile(f, id)
    } catch (e) {
      if (ticket === sequence.current) setNotice(String(e))
    }
  }
  useEffect(() => {
    if (!receiveHandoff) return
    const take = () => {
      void load(pageHandoff.take(id)[0])
      const hint = consumeReopenHint(id)
      if (hint) {
        sequence.current++
        changeRef.current("")
        setNotice("Choose " + hint + " again to continue.")
      }
    }
    const frame = requestAnimationFrame(take)
    window.addEventListener("local-toolkit-open-files", take)
    return () => {
      sequence.current++
      cancelAnimationFrame(frame)
      window.removeEventListener("local-toolkit-open-files", take)
    }
  }, [id, receiveHandoff])
  return {
    load,
    notice,
    setNotice,
    cancel: () => {
      sequence.current++
      setNotice("")
    },
  }
}
