import type { Spec } from "../types"
export const cipherSpecs: Spec[] = [
  "encrypt-file",
  "decrypt-file",
  "encrypt-text",
  "decrypt-text",
].map((id) => ({
  id,
  input: id.endsWith("file") ? "file" : "text",
  accept:
    id === "decrypt-file" ? ".enc" : id.endsWith("text") ? "text/plain" : "",
  fields: [{ key: "password", type: "text", label: "Password", initial: "" }],
}))
