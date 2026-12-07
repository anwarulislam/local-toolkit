import { select, type Spec } from "../types"
export const keyTypes = [
    "Ed25519 (recommended)",
    "RSA 2048",
    "RSA 3072",
    "RSA 4096",
    "ECDSA P-256",
    "ECDSA P-384",
  ],
  keyFormats = ["OpenSSH", "PEM", "JWK"]
export const keygenSpecs: Spec[] = [
  "key-pair-generator",
  "ssh-key-generator",
  "rsa-key-generator",
].map((id) => ({
  id,
  input: "none",
  accept: "",
  fields: [
    select(
      "type",
      "Key type",
      keyTypes,
      id === "rsa-key-generator" ? "RSA 3072" : keyTypes[0],
    ),
    { type: "text", key: "comment", label: "Comment", initial: "" },
  ],
}))
