import { specs } from "./manifest"
export type Descriptor = { name: string; type: string; extension?: string }
const mimeExt: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/bmp": "bmp",
  "image/avif": "avif",
  "application/json": "json",
  "text/csv": "csv",
  "text/plain": "txt",
  "application/pdf": "pdf",
  "application/zip": "zip",
}
function extension(f: Descriptor) {
  return (
    f.extension ??
    (f.type === "text/plain"
      ? f.name.match(/\.(json|tsv|csv)$/i)?.[1]
      : undefined) ??
    mimeExt[f.type] ??
    f.name.match(/\.([^.]+)$/)?.[1] ??
    ""
  )
    .toLowerCase()
    .replace(/^jpeg$/, "jpg")
}

function accepts(rule: string, file: Descriptor) {
  return rule.split(",").some(
    (v) =>
      v === "*/*" ||
      (v.startsWith(".")
        ? extension(file) ===
          v
            .slice(1)
            .toLowerCase()
            .replace(/^jpeg$/, "jpg")
        : v.endsWith("/*")
          ? file.type.startsWith(v.slice(0, -1))
          : !!v && file.type === v),
  )
}
export function suggestTools(files: readonly Descriptor[]) {
  if (!files.length) return []
  const pref = [
    ...(files.some((f) => /screen[ -]?(shot|capture)|snip/i.test(f.name))
      ? ["screenshot-studio"]
      : []),
    "image-compress",
    "screenshot-studio",
    "image-resize",
    ...(files.length === 1 ? ["pdf-page-counter"] : []),
    ...(files.length > 1
      ? ["batch-resize", "batch-convert", "batch-compress", "images-to-pdf"]
      : []),
    "pdf-merge",
    "json-formatter",
    ...(extension(files[0]) === "txt" ? ["word-counter"] : []),
    "csv-to-json",
    "word-counter",
    "zip-browser",
    "audio-converter",
    "file-inspector",
    "zip-create",
  ]
  const rank = (s: string) => {
    const i = pref.indexOf(s)
    return i < 0 ? 99 : i
  }
  // A wildcard is a fallback, just like an unrestricted file input.
  const generic = (accept: string) => Number(!accept || accept === "*/*")
  return specs
    .filter(
      (s) =>
        s.input !== "none" &&
        (s.input !== "text" || !!s.accept) &&
        (s.id !== "file-compare" || files.length === 2) &&
        (s.id !== "duplicate-files" || files.length > 1) &&
        (files.length === 1 ||
          s.id === "audio-converter" ||
          s.input === "files" ||
          s.input === "text-or-files") &&
        (!s.accept || files.every((f) => accepts(s.accept, f))),
    )
    .sort(
      (a, b) =>
        generic(a.accept) - generic(b.accept) ||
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
