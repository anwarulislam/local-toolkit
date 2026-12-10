import { select, type Spec } from "../types"
export const folderViews = ["Largest files", "By type", "By folder"]
export const folderSpecs: Spec[] = [
  "file-size-analyzer",
  "folder-inspector",
].map((id) => ({
  id,
  input: "files",
  accept: "*/*",
  fields: [
    select(
      "view",
      "View",
      folderViews,
      id === "folder-inspector" ? "By type" : "Largest files",
    ),
  ],
}))
