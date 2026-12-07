import { specs } from "./manifest"
type Descriptor = { name: string; type: string }
function accepts(rule: string, file: Descriptor) {
  return rule
    .split(",")
    .some((v) =>
      v.startsWith(".")
        ? file.name.toLowerCase().endsWith(v.toLowerCase())
        : v.endsWith("/*")
          ? file.type.startsWith(v.slice(0, -1))
          : !!v && file.type === v,
    )
}
export function suggestTools(files: readonly Descriptor[]) {
  if (!files.length) return []
  const pref = [
    "image-compress",
    "pdf-merge",
    "json-formatter",
    "csv-to-json",
    "word-counter",
    "zip-browser",
    "file-inspector",
    "zip-create",
  ]
  const rank = (s: string) => {
    const i = pref.indexOf(s)
    return i < 0 ? 99 : i
  }
  return specs
    .filter(
      (s) =>
        s.input !== "none" &&
        (files.length === 1 || s.input === "files") &&
        (!s.accept || files.every((f) => accepts(s.accept, f))),
    )
    .sort(
      (a, b) =>
        Number(!a.accept) - Number(!b.accept) ||
        rank(a.id) - rank(b.id) ||
        a.id.localeCompare(b.id),
    )
    .map((s) => s.id)
}
export function createHandoff() {
  let pending: { id: string; files: File[] } | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  const clear = () => {
    clearTimeout(timer)
    pending = undefined
  }
  return {
    put(id: string, files: File[]) {
      clear()
      pending = { id, files: [...files] }
      timer = setTimeout(clear, 120000)
    },
    take(id: string) {
      if (pending?.id !== id) return []
      const files = pending.files
      clear()
      return files
    },
    clear,
  }
}
export const pageHandoff = createHandoff()
