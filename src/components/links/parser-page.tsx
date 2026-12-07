"use client"
import { useState } from "react"
import { BenchFrame } from "../bench-frame"
import { Card } from "../ui/card"
import { Field, FieldLabel } from "../ui/field"
import { Input } from "../ui/input"
import { Textarea } from "../ui/textarea"
import { Checkbox } from "../ui/checkbox"
import { Alert, AlertDescription } from "../ui/alert"
import { CopyButton } from "../copy-button"
import { useTextSource } from "../editors/use-text-source"
import { describeTool } from "@/core"
import { githubLink, readLink } from "@/core/engines/url-tools"
import { PartsCard } from "./parts-card"
export function ParserPage({ id }: { id: string }) {
  const gh = id === "github-url-parser",
    [s, S] = useState(describeTool(id).example || ""),
    [all, A] = useState(false),
    [fragment, F] = useState(false),
    file = useTextSource(id, S)
  let link: ReturnType<typeof readLink> | undefined,
    git: ReturnType<typeof githubLink> | undefined,
    error = ""
  try {
    if (gh) git = githubLink(s)
    else link = readLink(s, { all, fragment })
  } catch (e) {
    error = e instanceof Error ? e.message : "Invalid URL."
  }
  const update = (v: string) => {
      file.cancel()
      S(v)
    },
    status =
      git?.status ||
      (link
        ? link.params.length +
          " parameters · " +
          link.params.filter((p) => p.tracking).length +
          " tracking"
        : "Enter a valid URL")
  return (
    <BenchFrame id={id} status={status}>
      <div
        className="link-grid"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          e.stopPropagation()
          void file.load(e.dataTransfer.files[0])
        }}
      >
        <Card className="link-card link-wide">
          <Field>
            <FieldLabel htmlFor="link-input">
              {gh ? "GitHub URL" : "URL"}
            </FieldLabel>
            {gh ? (
              <Input
                id="link-input"
                value={s}
                onChange={(e) => update(e.target.value)}
              />
            ) : (
              <Textarea
                id="link-input"
                value={s}
                onChange={(e) => update(e.target.value)}
              />
            )}
            {gh && (
              <small>
                Repository, file, folder, issue, pull request, commit, release,
                gist or SSH remote.
              </small>
            )}
            {file.notice && <small>{file.notice}</small>}
          </Field>
        </Card>
        {error && (
          <Alert className="link-wide">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {git && (
          <>
            <PartsCard label="Parts" rows={git.parts} copy={false} />
            <PartsCard label="Useful links" rows={git.links} />
          </>
        )}
        {link && (
          <>
            <Card className="link-card">
              <strong>Clean link</strong>
              <output>{link.clean}</output>
              <div className="link-actions">
                <CopyButton label="Copy clean link" text={link.clean} />
                {[
                  ["Remove all parameters", all, A],
                  ["Remove #fragment", fragment, F],
                ].map(([k, b, fn], i) => (
                  <Field orientation="horizontal" key={i}>
                    <Checkbox
                      id={"clean-" + i}
                      checked={b === true}
                      onCheckedChange={(v) => (fn as typeof F)(v === true)}
                    />
                    <FieldLabel htmlFor={"clean-" + i}>{String(k)}</FieldLabel>
                  </Field>
                ))}
              </div>
              <small>
                {link.removed.length
                  ? "Removed " + link.removed.join(", ")
                  : "No tracking parameters to remove."}
              </small>
            </Card>
            <PartsCard label="Parts" rows={link.parts} />
            {link.params.length > 0 && (
              <div className="link-wide">
                <PartsCard
                  label="Query parameters"
                  rows={link.params.map((p) => [p.key, p.value])}
                  marked={link.params.map((p) => p.tracking)}
                />
              </div>
            )}
          </>
        )}
      </div>
    </BenchFrame>
  )
}
