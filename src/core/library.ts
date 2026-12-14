import { isPalette, type Palette } from "./themes"
export type RecentFile = {
  key: string
  tool: string
  name: string
  size: number
  at: number
  thumbnail?: string
  saved?: boolean
}
export type Library = {
  favorites: string[]
  recent: string[]
  visits: Record<string, { count: number; at: number }>
  files: RecentFile[]
  palette: Palette
  collapsed: boolean
  quickKeys: boolean
  theme: "light" | "dark" | "system"
  remember: boolean
  rememberFiles: boolean
  keepCopies: boolean
}
export const emptyLibrary = (): Library => ({
  favorites: [],
  recent: [],
  visits: {},
  files: [],
  theme: "system",
  palette: "field",
  collapsed: false,
  quickKeys: true,
  remember: true,
  rememberFiles: true,
  keepCopies: false,
})
const idOK = (s: unknown): s is string =>
  typeof s === "string" &&
  /^[a-z0-9-]{1,100}$/.test(s) &&
  !Object.hasOwn(Object.prototype, s)
const isNumber = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= 0
function fileOK(x: RecentFile) {
  return (
    x &&
    typeof x.key === "string" &&
    typeof x.name === "string" &&
    x.name.length <= 512 &&
    idOK(x.tool) &&
    isNumber(x.size) &&
    isNumber(x.at)
  )
}
export function decodeLibrary(raw: string | null): Library {
  try {
    const d = JSON.parse(raw ?? "null")
    if (!d || d.version !== 1) return emptyLibrary()
    const ids = (v: unknown): string[] =>
      Array.isArray(v) ? [...new Set(v.filter(idOK))] : []
    const recent = d.remember === false ? [] : ids(d.recent).slice(0, 30),
      rememberFiles = d.rememberFiles ?? d.remember !== false
    return {
      favorites: ids(d.favorites),
      recent,
      visits: Object.fromEntries(
        recent.map((id) => [
          id,
          {
            count: Math.max(1, Math.floor(Number(d.visits?.[id]?.count) || 1)),
            at: isNumber(d.visits?.[id]?.at) ? d.visits[id].at : 0,
          },
        ]),
      ),
      files:
        rememberFiles && Array.isArray(d.files)
          ? d.files
              .filter(fileOK)
              .slice(0, 30)
              .map((f: RecentFile) => ({
                ...f,
                thumbnail:
                  typeof f.thumbnail === "string" &&
                  f.thumbnail.startsWith("data:image/jpeg;base64,")
                    ? f.thumbnail
                    : undefined,
              }))
          : [],
      palette: isPalette(d.palette) ? d.palette : "field",
      collapsed: d.collapsed === true,
      quickKeys: d.quickKeys !== false,
      theme: ["light", "dark", "system"].includes(d.theme) ? d.theme : "system",
      remember: d.remember !== false,
      rememberFiles: !!rememberFiles,
      keepCopies: !!(rememberFiles && d.keepCopies),
    }
  } catch {
    return emptyLibrary()
  }
}
export const encodeLibrary = (d: Library) =>
  JSON.stringify({ ...d, version: 1 })
export type LibraryAction =
  | { type: "star"; id: string }
  | { type: "visit"; id: string; at?: number }
  | { type: "palette"; palette: Palette }
  | { type: "collapsed"; value: boolean }
  | { type: "quickKeys"; value: boolean }
  | { type: "theme"; theme: Library["theme"] }
  | { type: "remember" | "rememberFiles" | "keepCopies"; value: boolean }
  | { type: "file"; file: RecentFile }
  | {
      type: "fileDetails"
      key: string
      at: number
      thumbnail?: string
      saved: boolean
    }
  | { type: "removeFile"; key: string }
  | { type: "clearHistory" | "clearFiles" | "clearRecent" | "erase" }
export function updateLibrary(l: Library, a: LibraryAction): Library {
  switch (a.type) {
    case "erase":
      return emptyLibrary()
    case "clearHistory":
      return { ...l, recent: [], visits: {} }
    case "clearFiles":
      return { ...l, files: [] }
    case "clearRecent":
      return { ...l, recent: [], visits: {}, files: [] }
    case "palette":
      return { ...l, palette: a.palette }
    case "quickKeys":
      return { ...l, quickKeys: a.value }
    case "collapsed":
      return { ...l, collapsed: a.value }
    case "theme":
      return { ...l, theme: a.theme }
    case "remember":
      return {
        ...l,
        remember: a.value,
        ...(!a.value && { recent: [], visits: {} }),
      }
    case "rememberFiles":
      return {
        ...l,
        rememberFiles: a.value,
        ...(!a.value && { files: [], keepCopies: false }),
      }
    case "keepCopies":
      return {
        ...l,
        keepCopies: l.rememberFiles && a.value,
        files: l.files.map((f) => ({ ...f, saved: a.value && f.saved })),
      }
    case "star":
      return {
        ...l,
        favorites: l.favorites.includes(a.id)
          ? l.favorites.filter((s) => s !== a.id)
          : [...l.favorites, a.id],
      }
    case "visit": {
      if (!l.remember || !idOK(a.id)) return l
      const recent = [a.id, ...l.recent.filter((s) => s !== a.id)].slice(0, 30)
      return {
        ...l,
        recent,
        visits: Object.fromEntries(
          recent.map((id) => [
            id,
            id === a.id
              ? { count: (l.visits[id]?.count ?? 0) + 1, at: a.at ?? 0 }
              : l.visits[id],
          ]),
        ),
      }
    }
    case "file":
      return l.rememberFiles
        ? {
            ...l,
            files: [
              a.file,
              ...l.files.filter((f) => f.key !== a.file.key),
            ].slice(0, 30),
          }
        : l
    case "fileDetails":
      return {
        ...l,
        files: l.files.map((f) =>
          f.key === a.key && f.at === a.at
            ? { ...f, thumbnail: a.thumbnail, saved: a.saved && l.keepCopies }
            : f,
        ),
      }
    case "removeFile":
      return { ...l, files: l.files.filter((f) => f.key !== a.key) }
  }
}
export function recentAge(at: number, now = Date.now()) {
  if (!at) return "Earlier"
  const mins = Math.max(0, Math.floor((now - at) / 60000))
  return mins < 1
    ? "Just now"
    : mins < 60
      ? mins + " min ago"
      : mins < 1440
        ? Math.floor(mins / 60) + " hr ago"
        : Math.floor(mins / 1440) + " d ago"
}
