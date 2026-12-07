"use client"
import { useState, useEffect, useCallback } from "react"
import { pageHandoff } from "@/core/handoff"
import { consumeReopenHint } from "@/core/reopen"
import { rememberFile } from "./use-library"
export function useLocalFile(id: string, accept: string, history = true) {
  const [file, F] = useState<File | null>(null),
    [hint, H] = useState("")
  const load = useCallback(
    (files: File[]) => {
      if (files[0]) {
        F(files[0])
        H("")
        if (history) void rememberFile(files[0], id)
      }
    },
    [id, history],
  )
  useEffect(() => {
    const take = () => {
        load(pageHandoff.take(id))
        const name = consumeReopenHint(id)
        if (name) {
          F(null)
          H(name)
        }
      },
      paste = (e: ClipboardEvent) => {
        if (
          e.defaultPrevented ||
          document.querySelector("[role=dialog]") ||
          (e.target instanceof Element &&
            e.target.closest("input,textarea,[contenteditable=true]"))
        )
          return
        const f = e.clipboardData?.files[0]
        if (
          f &&
          accept
            .split(",")
            .some((s) =>
              s === "*/*"
                ? true
                : s.startsWith(".")
                  ? f.name.toLowerCase().endsWith(s)
                  : s.endsWith("/*")
                    ? f.type.startsWith(s.slice(0, -1))
                    : f.type === s,
            )
        ) {
          e.preventDefault()
          load([f])
        }
      }
    const frame = requestAnimationFrame(take)
    window.addEventListener("local-toolkit-open-files", take)
    document.addEventListener("paste", paste)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("local-toolkit-open-files", take)
      document.removeEventListener("paste", paste)
    }
  }, [id, accept, load])
  return {
    file,
    hint,
    load,
    close: () => {
      F(null)
      H("")
    },
  }
}
