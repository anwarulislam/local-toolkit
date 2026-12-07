"use client"
import { useState } from "react"
import type { Options } from "@/core"
import { type PdfAudit, byteLabel } from "@/core/engines/pdf-audit"
import { metaLabels } from "@/core/engines/pdf-audit-specs"
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card"
import { Button } from "../ui/button"
import { Field, FieldGroup, FieldLabel } from "../ui/field"
import { Input } from "../ui/input"
import { AuditTable } from "./audit-table"
export type AuditProps = {
  audit: PdfAudit
  tab: string
  busy: boolean
  save: (o: Options) => Promise<void>
}
export function MetadataPanel({ audit: a, tab, busy, save }: AuditProps) {
  const [m, set] = useState(a.metadata),
    keys = Object.keys(metaLabels) as (keyof typeof metaLabels)[],
    found = keys.filter((k) => a.metadata[k])
  if (tab === "Remove metadata")
    return (
      <Card>
        <CardHeader>
          <CardTitle>{found.length} metadata fields found</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="audit-facts">
            {found.map((k) => (
              <div key={k}>
                <dt>{metaLabels[k].split(" (")[0]}</dt>
                <dd>{a.metadata[k]}</dd>
              </div>
            ))}
          </dl>
          <Button
            disabled={busy}
            onClick={() => void save({ action: "Remove metadata" })}
          >
            Remove all &amp; download
          </Button>
          <p className="mt-3 text-sm text-muted-foreground">
            Removes document information and XMP metadata. Page text, images,
            annotations and attachments remain in the file.
          </p>
        </CardContent>
      </Card>
    )
  if (tab === "Size analysis")
    return (
      <>
        <Card>
          <CardContent>
            <strong>{byteLabel(a.size)}</strong>{" "}
            <small>
              total · {a.pages.length} pages ·{" "}
              {byteLabel(Math.round(a.size / a.pages.length))} per page
            </small>
            <div className="audit-bar">
              {a.groups.map(([g, b], i) => (
                <span
                  key={g}
                  title={g}
                  style={{
                    width: (b.bytes / a.size) * 100 + "%",
                    background: [
                      "#fb6b60",
                      "#5173ff",
                      "#ffda58",
                      "#91d962",
                      "#b27af5",
                    ][i % 5],
                  }}
                />
              ))}
            </div>
            <dl className="audit-facts">
              {a.groups.map(([g, b]) => (
                <div key={g}>
                  <dt>
                    {g}
                    {b.count ? " (" + b.count + ")" : ""}
                  </dt>
                  <dd>
                    {byteLabel(b.bytes)} ·{" "}
                    {Math.round((100 * b.bytes) / a.size)}%
                  </dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
        <div className="audit-pair">
          <AuditTable
            title="Largest images"
            head={["Image", "Pixels", "Encoding", "Size"]}
            rows={a.images.map((im) => [
              "#" + im.index,
              im.width + " × " + im.height,
              im.encoding,
              byteLabel(im.size),
            ])}
            empty="No embedded images"
          />
          <AuditTable
            title="Embedded fonts"
            head={["Font", "Size"]}
            rows={a.fontFiles.map((f) => [f.name, byteLabel(f.size)])}
            empty="No embedded fonts"
          />
        </div>
      </>
    )
  return (
    <div className="audit-pair">
      <Card>
        <CardContent>
          <FieldGroup>
            {keys.map((k) => (
              <Field key={k}>
                <FieldLabel htmlFor={"meta-" + k}>{metaLabels[k]}</FieldLabel>
                <Input
                  id={"meta-" + k}
                  value={m[k]}
                  onChange={(e) => set({ ...m, [k]: e.target.value })}
                />
              </Field>
            ))}
            <Button
              disabled={busy}
              onClick={() => void save({ action: "Save metadata", ...m })}
            >
              Save PDF with this metadata
            </Button>
          </FieldGroup>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Document</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="audit-facts">
            {Object.entries({
              Created: a.created ? new Date(a.created).toLocaleString() : "—",
              Modified: a.modified
                ? new Date(a.modified).toLocaleString()
                : "—",
              "PDF version": a.version,
              Pages: a.pages.length,
              "XMP metadata": a.xmp ? "Present" : "None",
            }).map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
    </div>
  )
}
