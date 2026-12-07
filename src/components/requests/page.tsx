"use client"
import { useState, useEffect, useRef } from "react"
import { BenchFrame } from "../bench-frame"
import { MenuSelect } from "../menu-select"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { Card } from "../ui/card"
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "../ui/dialog"
import { ToolInput } from "../editors/tool-form"
import { Segments } from "../editors/codec-workspace"
import { CopyButton } from "../copy-button"
import {
  initialRequest,
  requestIds,
  languages,
  methods,
} from "@/core/engines/requests-specs"
import {
  importCurl,
  generateRequest,
  sendRequest,
} from "@/core/engines/requests"
import { RequestHeaders } from "./headers"
import { ResponsePanel } from "./response"
export function RequestPage({ id }: { id: string }) {
  const [v, V] = useState(initialRequest),
    [lang, L] = useState(languages[Math.max(requestIds.indexOf(id) - 2, 0)]),
    [view, W] = useState(id === "http-client" ? "Headers & body" : "Code"),
    [modal, M] = useState(id === "curl-converter"),
    [snippet, S] = useState(""),
    [msg, G] = useState(""),
    [err, E] = useState(""),
    [busy, B] = useState(false),
    [r, R] = useState<Awaited<ReturnType<typeof sendRequest>> | null>(null),
    controller = useRef<AbortController | null>(null)
  useEffect(() => () => controller.current?.abort(), [])
  let host = "",
    code = "",
    invalid = ""
  try {
    host = new URL(v.url).host
    code = generateRequest(v, lang)
  } catch (e) {
    invalid = e instanceof Error ? e.message : "Enter a valid URL."
  }
  async function send() {
    if (controller.current) return
    const c = new AbortController()
    controller.current = c
    const t = setTimeout(() => c.abort(), 30000)
    B(true)
    E("")
    R(null)
    try {
      const result = await sendRequest(v, c.signal)
      if (!c.signal.aborted) R(result)
    } catch (e) {
      E(
        c.signal.aborted
          ? "Request stopped or timed out."
          : (e instanceof Error ? e.message : "Request failed") +
              ". Check the URL, connectivity and the server’s CORS policy.",
      )
    } finally {
      clearTimeout(t)
      controller.current = null
      B(false)
    }
  }
  return (
    <BenchFrame
      id={id}
      connects
      status={
        err ||
        (r
          ? r.status +
            " " +
            r.statusText +
            " · " +
            r.ms +
            " ms · " +
            r.bytes +
            " B"
          : host
            ? "Will send directly from your browser to " + host
            : "Enter a request URL")
      }
      commands={
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            G("")
            M(true)
          }}
        >
          Import cURL
        </Button>
      }
    >
      <div className="mx-auto grid max-w-5xl content-start gap-4 p-4">
        <div className="grid grid-cols-[6.8rem_minmax(0,1fr)_auto] gap-2">
          <MenuSelect
            label="Method"
            value={v.method}
            options={methods}
            change={(method) => V({ ...v, method })}
          />
          <Input
            aria-label="URL"
            type="url"
            value={v.url}
            onChange={(e) => V({ ...v, url: e.target.value })}
          />
          <Button
            disabled={!!invalid && !busy}
            onClick={() => (busy ? controller.current?.abort() : void send())}
          >
            {busy ? "Cancel" : "Send"}
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          Send contacts the chosen URL directly from this browser. Cookies are
          omitted. The server must allow cross-origin requests for you to read
          its response.
        </p>
        <Segments
          label="Request view"
          choices={["Headers & body", "Code"]}
          value={view}
          change={W}
        />
        <Card className="p-4">
          {view === "Code" ? (
            <>
              <div className="flex flex-wrap items-center justify-between">
                <Segments
                  label="Code language"
                  choices={languages}
                  value={lang}
                  change={L}
                />
                <CopyButton label="Copy code" text={code} />
              </div>
              <pre
                aria-label="Generated code"
                className="max-h-96 overflow-auto whitespace-pre-wrap break-words"
              >
                {code || invalid}
              </pre>
            </>
          ) : (
            <RequestHeaders v={v} change={V} />
          )}
        </Card>
        {err && <p role="alert">{err}</p>}
        {r && <ResponsePanel r={r} />}
      </div>
      <Dialog open={modal} onOpenChange={M}>
        <DialogContent>
          <DialogTitle>Import a cURL command</DialogTitle>
          <DialogDescription>
            Paste a single request copied from your browser’s network panel.
            Importing a request does not send it.
          </DialogDescription>
          <ToolInput
            label="cURL"
            multi
            value={snippet}
            change={S}
            placeholder="curl 'https://example.com/api'"
          />
          {msg && <p role="alert">{msg}</p>}
          <DialogFooter>
            <Button variant="outline" onClick={() => M(false)}>
              Cancel
            </Button>
            <Button
              disabled={!snippet.trim()}
              onClick={() => {
                try {
                  V(importCurl(snippet))
                  R(null)
                  E("")
                  S("")
                  M(false)
                  G("")
                } catch (e) {
                  G(e instanceof Error ? e.message : "Could not import cURL.")
                }
              }}
            >
              Import
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </BenchFrame>
  )
}
