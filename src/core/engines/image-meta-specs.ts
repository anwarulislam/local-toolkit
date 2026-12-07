import type { Spec } from "../types"
export const metaIds = [
  "image-metadata",
  "exif-viewer",
  "remove-metadata",
  "exif-remover",
]
export const metaSpecs: Spec[] = metaIds.map((id, i) => ({
  id,
  input: i < 2 ? "file" : "files",
  accept: "image/*",
  fields: [],
}))
