import { numeric, select, type Spec } from "../types"
export const fileSpecs: Spec[] = [
  "file-inspector",
  "file-type-detector",
  "hex-viewer",
  "file-hash",
  "duplicate-files",
  "file-compare",
  "zip-create",
  "zip-browser",
].map((id) => ({
  id,
  input: ["duplicate-files", "file-compare", "zip-create"].includes(id)
    ? "files"
    : "file",
  accept: id === "zip-browser" ? ".zip" : "",
  fields:
    id === "file-hash"
      ? [select("algorithm", "Algorithm", ["SHA-256", "SHA-384", "SHA-512"])]
      : id === "hex-viewer"
        ? [
            numeric("offset", "Start byte", 0, 67108864, 1, 0),
            numeric("length", "Bytes to display", 16, 16384, 1, 512),
          ]
        : [],
  note:
    id === "zip-browser"
      ? "Lists archive entries and sizes without extracting them."
      : id === "zip-create"
        ? "Adds files in the selected order. Duplicate basenames receive a numeric suffix."
        : undefined,
}))
