import type { Engine } from "../types"

export function fileCategory(file: Blob, path: string) {
  const ext = path.split(".").pop()?.toLowerCase() || ""
  for (const [category, extensions] of Object.entries({
    Images: "png jpg jpeg gif bmp svg avif heic webp tiff ico",
    Video: "mp4 mov mkv webm avi m4v",
    Audio: "mp3 aac wav m4a ogg opus flac",
    Documents: "pdf doc docx ppt pptx xls xlsx odt ods",
    Text: "txt md rtf csv tsv",
    Code: "html css js ts jsx tsx py java c h cpp rs go json yaml yml xml sh",
    Archives: "zip tar gz bz2 rar 7z tgz",
    Fonts: "ttf otf woff woff2",
  }))
    if (extensions.split(" ").includes(ext)) return category
  return (
    (
      {
        image: "Images",
        video: "Video",
        audio: "Audio",
        text: "Text",
        font: "Fonts",
      } as Record<string, string>
    )[file.type.split("/")[0]] || "Other"
  )
}
export function folderReport(files: readonly Blob[], view: string) {
  const rows = files
    .map((file, i) => {
      const path =
        (file as File).webkitRelativePath ||
        (file as File).name ||
        "File " + (i + 1)
      return {
        name: path,
        bytes: file.size,
        type: fileCategory(file, path),
        folder: path.includes("/")
          ? path.slice(0, path.lastIndexOf("/"))
          : "(root)",
      }
    })
    .sort((a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name))
  const total = rows.reduce((n, r) => n + r.bytes, 0)
  const grouped = new Map<
    string,
    { name: string; bytes: number; files: number }
  >()
  if (view !== "Largest files")
    for (const row of rows) {
      const name = view === "By type" ? row.type : row.folder
      const group = grouped.get(name) || { name, bytes: 0, files: 0 }
      group.files++
      group.bytes += row.bytes
      grouped.set(name, group)
    }
  return {
    total,
    count: rows.length,
    largest: rows[0],
    rows:
      view === "Largest files"
        ? rows.map((r) => ({ name: r.name, bytes: r.bytes, files: 1 }))
        : [...grouped.values()].sort(
            (a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name),
          ),
  }
}
export const runFolder: Engine = (input, o, id) => ({
  value: JSON.stringify(folderReport(input as Blob[], String(o.view)), null, 2),
  mime: "application/json",
  filename: id + ".json",
})
