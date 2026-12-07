"use client"
import { useMemo, useSyncExternalStore } from "react"
import {
  decodeLibrary,
  encodeLibrary,
  updateLibrary,
  type LibraryAction,
} from "@/core/library"
import {
  eraseCopies,
  removeCopies,
  copyKey,
  storeCopy,
} from "@/core/recent-copies"
import { libraryKey as key, legacyLibraryKey as legacyKey } from "@/core/themes"
const event = "toolkit-library-change"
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
  const before = decodeLibrary(raw()),
    after = updateLibrary(before, action)
  const next = action.type === "erase" ? null : encodeLibrary(after)
  if (
    action.type === "erase" ||
    action.type === "clearRecent" ||
    action.type === "clearFiles" ||
    ((action.type === "keepCopies" || action.type === "rememberFiles") &&
      !action.value)
  )
    void eraseCopies().catch(() => {})
  else {
    const kept = new Set(after.files.map(copyKey)),
      obsolete = before.files.map(copyKey).filter((k) => !kept.has(k))
    if (obsolete.length) void removeCopies(obsolete).catch(() => {})
  }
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

export async function rememberFile(file: File, tool: string) {
  const lib = decodeLibrary(raw())
  if (!lib.rememberFiles) return
  const key = JSON.stringify([file.name, file.size, file.lastModified]),
    prior = lib.files.find((f) => f.key === key),
    at = Math.max(Date.now(), (prior?.at ?? 0) + 1),
    entry = { key, name: file.name, size: file.size, at, tool }
  dispatch({ type: "file", file: entry })
  let thumbnail: string | undefined,
    saved = false
  const stillCurrent = () =>
    decodeLibrary(raw()).files.some((f) => f.key === key && f.at === at)
  if (
    /^image\/(png|jpeg|webp|gif|avif|bmp)$/.test(file.type) &&
    file.size <= 32 * 1024 * 1024
  ) {
    try {
      const bmp = await createImageBitmap(file, {
        resizeWidth: 96,
        resizeQuality: "low",
      })
      try {
        const c = document.createElement("canvas")
        c.width = 96
        c.height = 72
        const ctx = c.getContext("2d")!
        ctx.fillStyle = "#f5efff"
        ctx.fillRect(0, 0, 96, 72)
        const scale = Math.min(96 / bmp.width, 72 / bmp.height),
          w = bmp.width * scale,
          h = bmp.height * scale
        ctx.drawImage(bmp, (96 - w) / 2, (72 - h) / 2, w, h)
        thumbnail = c.toDataURL("image/jpeg", 0.65)
      } finally {
        bmp.close()
      }
    } catch {}
  }
  if (
    lib.keepCopies &&
    file.size <= 25 * 1024 * 1024 &&
    stillCurrent() &&
    decodeLibrary(raw()).keepCopies
  ) {
    try {
      await storeCopy(copyKey(entry), file)
      saved = true
    } catch {}
  }
  if (saved && (!stillCurrent() || !decodeLibrary(raw()).keepCopies))
    await removeCopies([copyKey(entry)]).catch(() => {})
  if (stillCurrent())
    dispatch({ type: "fileDetails", key, at, thumbnail, saved })
}

export function estimatedLibraryBytes() {
  const state = raw()
  if (!state || unavailable) return 0
  const saved = decodeLibrary(state).files.reduce(
    (n, f) => n + (f.saved ? f.size : 0),
    0,
  )
  return new Blob([state]).size + saved
}
