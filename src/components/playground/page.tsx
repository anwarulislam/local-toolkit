"use client"
import { useState, useEffect, useRef } from "react"
import dynamic from "next/dynamic"
import { BenchFrame } from "../bench-frame"
import { Button } from "../ui/button"
import { Card } from "../ui/card"
import { CleanCheck } from "../editors/cleaner-page"
import { Segments } from "../editors/codec-workspace"
import { playIds, samplePlay, langs } from "@/core/engines/playground-specs"
import { previewDocument, type Project } from "@/core/engines/playground"
const Editor = dynamic(() => import("./editor").then((m) => m.SourceEditor), {
  ssr: false,
})
type Frame = { token: string; doc: string }
function build(p: Project) {
  const token = crypto.randomUUID()
  return { token, doc: previewDocument(p, token) }
}
export function PlaygroundPage({ id }: { id: string }) {
  const [project, P] = useState(samplePlay),
    [lang, L] = useState(langs[playIds.indexOf(id)]),
    [auto, A] = useState(true),
    [frame, F] = useState<Frame | null>(null),
    [logs, G] = useState<{ level: string; text: string }[]>([]),
    iframe = useRef<HTMLIFrameElement>(null),
    latest = useRef<Frame | null>(null),
    key = lang === "HTML" ? "html" : lang === "CSS" ? "css" : "js"
  function run(p: Project) {
    const f = build(p)
    latest.current = f
    G([])
    F(f)
  }
  useEffect(() => {
    const receive = (e: MessageEvent) => {
      if (
        e.origin !== "null" ||
        e.source !== iframe.current?.contentWindow ||
        e.data?.type !== "local-toolkit-console" ||
        e.data.token !== latest.current?.token ||
        typeof e.data.text !== "string"
      )
        return
      G((v) =>
        v.length >= 200
          ? v
          : [
              ...v,
              { level: String(e.data.level), text: e.data.text.slice(0, 5000) },
            ],
      )
    }
    window.addEventListener("message", receive)
    return () => window.removeEventListener("message", receive)
  }, [])
  useEffect(() => {
    if (!auto) return
    const delay = setTimeout(() => run(project), latest.current ? 350 : 0)
    return () => clearTimeout(delay)
  }, [project, auto])
  return (
    <BenchFrame
      id={id}
      status="Preview runs in an isolated frame. Network requests and browser storage are restricted."
      commands={
        <>
          <CleanCheck label="Auto-run" v={auto} set={A} />
          <Button
            variant="outline"
            onClick={() => {
              P(samplePlay)
              run(samplePlay)
            }}
          >
            Reset
          </Button>
          <Button
            data-tool-run
            aria-keyshortcuts="Control+Enter Meta+Enter"
            onClick={() => run(project)}
          >
            Run
          </Button>
        </>
      }
    >
      <div className="grid h-full min-h-96 gap-3 p-3 lg:grid-cols-2">
        <Card className="grid min-w-0 grid-rows-[auto_1fr] gap-2 overflow-hidden p-2">
          <Segments
            label="Editor language"
            choices={langs}
            value={lang}
            change={L}
          />
          <Editor
            key={lang}
            lang={lang}
            value={project[key]}
            run={() => run(project)}
            change={(s) => P((p) => (p[key] === s ? p : { ...p, [key]: s }))}
          />
        </Card>
        <div className="grid min-w-0 grid-rows-[minmax(16rem,2fr)_minmax(8rem,1fr)] gap-3">
          <Card className="grid grid-rows-[auto_1fr] gap-1 overflow-hidden p-2">
            <h2>Preview</h2>
            {frame && (
              <iframe
                ref={iframe}
                key={frame.token}
                srcDoc={frame.doc}
                title="Playground preview"
                sandbox="allow-scripts"
                referrerPolicy="no-referrer"
                className="h-full min-h-52 w-full bg-white"
              />
            )}
          </Card>
          <Card className="grid grid-rows-[auto_1fr] gap-2 overflow-hidden p-2">
            <div className="flex items-center justify-between">
              <h2>Console</h2>
              <Button variant="ghost" size="sm" onClick={() => G([])}>
                Clear
              </Button>
            </div>
            <div
              role="log"
              aria-label="Console output"
              className="overflow-auto font-mono text-sm"
            >
              {logs.length ? (
                logs.map((v, i) => (
                  <pre
                    key={i}
                    className={
                      v.level === "error"
                        ? "whitespace-pre-wrap text-destructive"
                        : "whitespace-pre-wrap"
                    }
                  >
                    {v.text}
                  </pre>
                ))
              ) : (
                <span className="text-muted-foreground">
                  console.log output appears here
                </span>
              )}
            </div>
          </Card>
        </div>
      </div>
    </BenchFrame>
  )
}
