import { select, toggle, type Spec } from "../types"
export const editorIds = [
  "pdf-editor",
  "pdf-studio",
  "pdf-organizer",
  "pdf-annotate",
  "pdf-sign",
  "pdf-redact",
]
export const editSpecs: Spec[] = [
  ...editorIds.map((id): Spec => ({
    id,
    input: id === "pdf-redact" ? "file" : "files",
    accept: id === "pdf-redact" ? ".pdf" : ".pdf,.png,.jpg,.jpeg",
    browser: true,
    fields: [
      { key: "pages", label: "Page edits (JSON)", type: "text", initial: "" },
      select("dpi", "Resolution of redacted pages", ["150", "200", "300"]),
      toggle("flatten", "Flatten every page"),
      { key: "title", label: "Document title", type: "text", initial: "" },
      { key: "author", label: "Author", type: "text", initial: "" },
      {
        key: "forms",
        label: "Form values (JSON)",
        type: "text",
        initial: "{}",
      },
    ],
  })),
  {
    id: "pdf-delete-blank",
    input: "file",
    accept: ".pdf",
    browser: true,
    fields: [
      select(
        "mode",
        "Split mode",
        ["Pick", "Remove", "Ranges", "Each", "Every N"],
        "Remove",
      ),
      { key: "pages", label: "Pages or ranges", type: "text", initial: "1" },
      {
        key: "size",
        label: "Pages per group",
        type: "number",
        min: 1,
        max: 5000,
        step: 1,
        initial: 1,
      },
    ],
  },
]
