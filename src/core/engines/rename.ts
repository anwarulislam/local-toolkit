import { RE2JS } from "re2js"
import { zipSync } from "fflate"
import type { Engine, Options } from "../types"
export function renamePlan(files: Blob[], o: Options) {
  const sorted = files.map((file, i) => ({
    file,
    name: (file as File).name || "file-" + (i + 1),
    date: (file as File).lastModified ?? 0,
  }))
  if (o.order === "Name") sorted.sort((a, b) => a.name.localeCompare(b.name))
  if (o.order === "Date") sorted.sort((a, b) => a.date - b.date)
  if (o.order === "Size") sorted.sort((a, b) => a.file.size - b.file.size)
  const used = new Set<string>(),
    re = o.regex && o.find ? RE2JS.compile(String(o.find)) : null
  return sorted.map(({ file, name, date }, i) => {
    const dot = name.lastIndexOf("."),
      ext = dot > 0 ? name.slice(dot + 1) : "",
      stem = dot > 0 ? name.slice(0, dot) : name
    const original = o.find
      ? re
        ? re.matcher(stem).replaceAll(String(o.replace))
        : stem.replaceAll(String(o.find), () => String(o.replace))
      : stem
    const tokens: Record<string, string> = {
      name: original,
      n: String(i + Number(o.start)).padStart(Number(o.digits), "0"),
      date: new Date(date).toISOString().slice(0, 10),
      size: String(file.size),
      ext,
    }
    let base = String(o.pattern).replace(
      /\{(name|n|date|size|ext)\}/g,
      (_, k) => tokens[k],
    )
    if (o.casing === "lower") base = base.toLowerCase()
    if (o.casing === "UPPER") base = base.toUpperCase()
    if (o.casing === "Title")
      base = base.toLowerCase().replace(/\b\p{L}/gu, (s) => s.toUpperCase())
    if (o.spaces !== "Keep spaces")
      base = base.replace(/\s+/g, o.spaces === "→ -" ? "-" : "_")
    base =
      base
        .replace(/[<>:"/\\|?*]/g, "_")
        .replace(/^[. ]+|[. ]+$/g, "")
        .slice(0, 200) || "file"
    const ending =
      ext && !String(o.pattern).includes("{ext}")
        ? "." + ext.replace(/[<>:"/\\|?*]/g, "_")
        : ""
    let output = base + ending,
      n = 1
    while (used.has(output.toLowerCase()))
      output = base + " (" + ++n + ")" + ending
    used.add(output.toLowerCase())
    return { file, name, output }
  })
}
export const runRename: Engine = async (input, o) => {
  const files = input as Blob[]
  if (files.reduce((n, f) => n + f.size, 0) > 128 * 1024 * 1024)
    throw new Error("Select up to 128 MiB for ZIP export.")
  const entries: Record<string, Uint8Array> = Object.create(null)
  for (const row of renamePlan(files, o))
    entries[row.output] = new Uint8Array(await row.file.arrayBuffer())
  return {
    value: new Blob([new Uint8Array(zipSync(entries, { level: 0 }))], {
      type: "application/zip",
    }),
    filename: "renamed.zip",
    mime: "application/zip",
  }
}
