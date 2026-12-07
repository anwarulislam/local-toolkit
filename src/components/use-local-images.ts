"use client"
import { useCallback, useEffect, useState } from "react"
import { pageHandoff } from "@/core/handoff"
import { consumeReopenHint } from "@/core/reopen"
import { checkBatchSize } from "@/core/engines/batch-specs"
import { rememberFile } from "./use-library"
export function useLocalImages(id: string) {
  const [state, set] = useState<{
      files: File[]
      index: number
      error: string
    }>({ files: [], index: 0, error: "" }),
    [hint, H] = useState("")
  const add = useCallback(
    (added: File[]) => {
      if (!added.length) return
      H("")
      set((s) => {
        try {
          checkBatchSize([...s.files, ...added])
          return {
            files: [...s.files, ...added],
            index: s.files.length ? s.index : 0,
            error: "",
          }
        } catch (e) {
          return {
            ...s,
            error: e instanceof Error ? e.message : "Cannot add images.",
          }
        }
      })
      void rememberFile(added[0], id)
    },
    [id],
  )
  useEffect(() => {
    const take = () => {
        add(pageHandoff.take(id))
        const h = consumeReopenHint(id)
        if (h) H(h)
      },
      paste = (e: ClipboardEvent) => {
        if (
          e.defaultPrevented ||
          document.querySelector("[role=dialog]") ||
          (e.target instanceof Element &&
            e.target.closest("input,textarea,[contenteditable=true]"))
        )
          return
        const f = [...(e.clipboardData?.files || [])].filter((f) =>
          f.type.startsWith("image/"),
        )
        if (f.length) {
          e.preventDefault()
          add(f)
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
  }, [id, add])
  return {
    ...state,
    hint,
    add,
    select: (i: number) => set((s) => ({ ...s, index: i })),
    remove: (i: number) =>
      set((s) => {
        const fs = s.files.filter((_, j) => j !== i)
        return {
          files: fs,
          index: Math.max(
            0,
            Math.min(s.index - (i < s.index ? 1 : 0), fs.length - 1),
          ),
          error: "",
        }
      }),
  }
}
