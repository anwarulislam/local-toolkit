import { select, type Spec } from "../types"
export const encFormats = ["Base64", "Data URL", "Base64URL"]
export const b64Specs: Spec[] = [
  "base64",
  "base64-decode",
  "image-to-base64",
].map((id) => ({
  id,
  input: "text-or-file",
  accept: id.startsWith("image") ? "image/*" : "",
  fields: [
    select(
      "direction",
      "Direction",
      ["Encode", "Decode"],
      id === "base64-decode" ? "Decode" : "Encode",
    ),
    select("format", "Format", encFormats),
    select(
      "output",
      "Decode to",
      ["Text", "File"],
      id === "image-to-base64" ? "File" : "Text",
    ),
  ],
}))
