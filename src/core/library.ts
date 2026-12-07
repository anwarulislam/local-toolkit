// All persistence is supplied by the caller. No file contents or tool inputs enter this model.
export type Library = {
  favorites: string[]
  recent: string[]
  theme: "light" | "dark" | "system"
  remember: boolean
}
export const emptyLibrary = (): Library => ({
  favorites: [],
  recent: [],
  theme: "light",
  remember: true,
})
export function decodeLibrary(raw: string | null): Library {
  try {
    const d = JSON.parse(raw ?? "null")
    if (!d || d.version !== 1) return emptyLibrary()
    const ids = (v: unknown) =>
      Array.isArray(v)
        ? [
            ...new Set(
              v.filter(
                (s): s is string =>
                  typeof s === "string" && /^[a-z0-9-]{1,100}$/.test(s),
              ),
            ),
          ]
        : []
    return {
      favorites: ids(d.favorites),
      recent: d.remember === false ? [] : ids(d.recent).slice(0, 30),
      theme: ["light", "dark", "system"].includes(d.theme) ? d.theme : "light",
      remember: d.remember !== false,
    }
  } catch {
    return emptyLibrary()
  }
}
export const encodeLibrary = (d: Library) =>
  JSON.stringify({ ...d, version: 1 })
export type LibraryAction =
  | { type: "star" | "visit"; id: string }
  | { type: "theme"; theme: Library["theme"] }
  | { type: "remember"; value: boolean }
  | { type: "clearHistory" }
  | { type: "erase" }
export function updateLibrary(lib: Library, action: LibraryAction): Library {
  switch (action.type) {
    case "erase":
      return emptyLibrary()
    case "clearHistory":
      return { ...lib, recent: [] }
    case "theme":
      return { ...lib, theme: action.theme }
    case "remember":
      return {
        ...lib,
        remember: action.value,
        recent: action.value ? lib.recent : [],
      }
    case "star":
      return {
        ...lib,
        favorites: lib.favorites.includes(action.id)
          ? lib.favorites.filter((s) => s !== action.id)
          : [...lib.favorites, action.id],
      }
    case "visit":
      return lib.remember
        ? {
            ...lib,
            recent: [
              action.id,
              ...lib.recent.filter((s) => s !== action.id),
            ].slice(0, 30),
          }
        : lib
  }
}
