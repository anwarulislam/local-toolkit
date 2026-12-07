"use client"
import { useState } from "react"
import { Card } from "../ui/card"
import { Segments } from "../editors/codec-workspace"
import { CopyButton } from "../copy-button"
import type { sendRequest } from "@/core/engines/requests"
export function ResponsePanel({
  r,
}: {
  r: Awaited<ReturnType<typeof sendRequest>>
}) {
  const [tab, T] = useState("Body"),
    head = "Headers (" + Object.keys(r.headers).length + ")"
  let body = r.raw
  if (r.headers["content-type"]?.includes("json")) {
    try {
      body = JSON.stringify(JSON.parse(body), null, 2)
    } catch {
      /* Invalid JSON remains visible as received. */
    }
  }
  const s =
    tab === "Body"
      ? body
      : Object.entries(r.headers)
          .map(([k, v]) => k + ": " + v)
          .join("\n")
  return (
    <Card className="gap-2 p-4">
      <h2>
        {r.status} {r.statusText}
      </h2>
      <small>
        {r.ms} ms · {r.bytes} B · {r.headers["content-type"]}
      </small>
      <div className="flex items-center justify-between">
        <Segments
          label="Response view"
          choices={["Body", head]}
          value={tab}
          change={T}
        />
        <CopyButton
          label={"Copy " + (tab === "Body" ? "body" : "headers")}
          text={s}
        />
      </div>
      <pre
        className="max-h-96 overflow-auto whitespace-pre-wrap break-words"
        aria-label="Response content"
      >
        {s || "(empty)"}
      </pre>
    </Card>
  )
}
