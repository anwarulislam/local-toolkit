"use client"
import { useMemo, useSyncExternalStore } from "react"
import {
  decodeLibrary,
  encodeLibrary,
  updateLibrary,
  type LibraryAction,
} from "@/core/library"
const key = "local-toolkit:library:v1",
  legacyKey = "browser-toolkit:library:v1",
  event = "toolkit-library-change"
let memory: string | null = null,
  unavailable = false
function raw() {
  if (unavailable) return memory
  try {
    return localStorage.getItem(key) ?? localStorage.getItem(legacyKey)
  } catch {
    unavailable = true
    return memory
  }
}
export function dispatch(action: LibraryAction) {
  const next =
    action.type === "erase"
      ? null
      : encodeLibrary(updateLibrary(decodeLibrary(raw()), action))
  memory = next
  try {
    if (next === null) localStorage.removeItem(key)
    else localStorage.setItem(key, next)
    localStorage.removeItem(legacyKey)
  } catch {
    unavailable = true
  }
  window.dispatchEvent(new Event(event))
}
function subscribe(fn: () => void) {
  const storage = (e: StorageEvent) => {
    if (e.key === null || e.key === key || e.key === legacyKey) fn()
  }
  window.addEventListener(event, fn)
  window.addEventListener("storage", storage)
  return () => {
    window.removeEventListener(event, fn)
    window.removeEventListener("storage", storage)
  }
}
export function useLibrary() {
  const state = useSyncExternalStore(subscribe, raw, () => null)
  return useMemo(() => decodeLibrary(state), [state])
}
