import { select, toggle, type Spec, type Field } from "../types"
const secret = (key: string, label: string): Field => ({
  key,
  label,
  initial: "",
  type: "text",
})
export const permissions = {
  print: "Print",
  fullPrint: "Print at full quality",
  extract: "Copy text and images",
  modify: "Edit content",
  annotate: "Comment and annotate",
  form: "Fill in forms",
  assemble: "Insert, rotate or delete pages",
  accessibility: "Screen readers & accessibility",
}
export const protectionSpecs: Spec[] = [
  "pdf-protect",
  "pdf-change-password",
  "pdf-unlock",
  "pdf-restrict",
].map((id) => ({
  id,
  input: "file",
  accept: ".pdf,application/pdf",
  browser: true,
  fields: [
    ...(["pdf-unlock", "pdf-change-password"].includes(id)
      ? [secret("current", "Current password")]
      : []),
    ...(id === "pdf-unlock"
      ? []
      : [
          secret(
            "password",
            id === "pdf-restrict"
              ? "Open password (optional)"
              : id === "pdf-protect"
                ? "Password"
                : "New password",
          ),
          select("encryption", "Encryption", ["AES-256", "AES-128"]),
          toggle(
            "restrict",
            "Restrict what readers can do",
            id === "pdf-restrict",
          ),
          ...Object.entries(permissions).map(([k, label]) =>
            toggle(k, label, id !== "pdf-restrict" || k === "accessibility"),
          ),
          secret("owner", "Owner password (optional)"),
        ]),
  ],
}))
