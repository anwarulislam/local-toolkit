"use client"
import { AuditTable } from "./audit-table"
import type { AuditProps } from "./metadata-panel"
import { byteLabel } from "@/core/engines/pdf-audit"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardAction,
} from "../ui/card"
import { Button } from "../ui/button"
export function StructurePanel({ audit: a, tab, busy, save }: AuditProps) {
  if (tab === "Pages")
    return (
      <AuditTable
        title="Pages"
        head={[
          "Page",
          "Size (pt)",
          "Paper",
          "Orientation",
          "Rotation",
          "Media box",
          "Crop box",
        ]}
        rows={a.pages.map((p) => [
          p.page,
          p.width + " × " + p.height,
          p.paper,
          p.orientation,
          p.rotation + "°",
          p.media,
          p.crop,
        ])}
        empty="No pages"
      />
    )
  if (tab === "Fonts")
    return (
      <AuditTable
        title="Fonts"
        head={["Font", "Type", "Embedded", "Subset", "Encoding", "Pages"]}
        rows={a.fonts.map((f) => [
          f.name,
          f.type,
          f.embedded ? "Yes" : "No: viewer substitutes",
          f.subset ? "Yes" : "No",
          f.encoding,
          f.pages.join(", "),
        ])}
        empty="No fonts"
      />
    )
  if (tab === "Attachments")
    return a.attachments.length ? (
      a.attachments.map((f, i) => (
        <Card key={i}>
          <CardHeader>
            <CardTitle>{f.name}</CardTitle>
            <CardDescription>
              {f.mime} · {byteLabel(f.size)}{" "}
              {f.description && " · " + f.description}
            </CardDescription>
            <CardAction>
              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() =>
                  void save({
                    action: "Extract attachment",
                    attachment: f.name,
                  })
                }
              >
                Save
              </Button>
            </CardAction>
          </CardHeader>
        </Card>
      ))
    ) : (
      <Card>
        <CardHeader>No embedded file attachments.</CardHeader>
      </Card>
    )
  if (tab === "Images & annotations")
    return (
      <div className="audit-pair">
        <AuditTable
          title="Image color spaces"
          head={["Color space", "Images"]}
          rows={Object.entries(a.colorSpaces)}
          empty="No images"
        />
        <AuditTable
          title="Annotations"
          head={["Type", "Count"]}
          rows={Object.entries(a.annotations)}
          empty="None"
        />
      </div>
    )
  const facts = {
    "PDF version": a.version,
    Pages: a.pages.length,
    "Page sizes": [
      ...new Set(a.pages.map((p) => p.paper + " " + p.orientation)),
    ].join(", "),
    Objects: a.objects,
    Encrypted: a.encrypted ? "Yes" : "No",
    "Form fields": a.fields,
    JavaScript: a.javascript ? "Present" : "None found",
    "Tagged (accessible)": a.tagged ? "Yes" : "No",
    "Fast web view": a.linearized ? "Yes" : "No",
    Fonts:
      a.fonts.length +
      " (" +
      a.fonts.filter((f) => !f.embedded).length +
      " not embedded)",
    Attachments: a.attachments.length,
    Annotations: Object.values(a.annotations).reduce((n, v) => n + v, 0),
  }
  return (
    <div className="audit-cards">
      {Object.entries(facts).map(([k, v]) => (
        <Card key={k}>
          <CardHeader>
            <CardDescription>{k}</CardDescription>
            <CardTitle>{v}</CardTitle>
          </CardHeader>
        </Card>
      ))}
    </div>
  )
}
