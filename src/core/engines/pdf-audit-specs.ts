import { select, type Field, type Spec } from "../types"
export const metaLabels = {
  title: "Title",
  author: "Author",
  subject: "Subject",
  keywords: "Keywords (comma-separated)",
  creator: "Creator (app that made the original)",
  producer: "Producer (app that wrote the PDF)",
}
export const metaIds = [
  "pdf-inspector",
  "pdf-remove-metadata",
  "pdf-size-analyzer",
]
export const auditIds = [
  ...metaIds,
  "pdf-structure",
  "pdf-fonts",
  "pdf-attachments",
  "pdf-color-space",
]
export const pdfAuditSpecs: Spec[] = auditIds.map((id) => ({
  id,
  input: "file",
  accept: ".pdf,application/pdf",
  fields: [
    select(
      "action",
      "Action",
      ["Inspect", "Save metadata", "Remove metadata", "Extract attachment"],
      id === "pdf-remove-metadata" ? "Remove metadata" : "Inspect",
    ),
    ...Object.entries(metaLabels).map(([key, label]): Field => ({
      key,
      label,
      type: "text",
      initial: "",
    })),
    {
      key: "attachment",
      label: "Attachment filename",
      type: "text",
      initial: "",
    },
  ],
}))
