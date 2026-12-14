"use client"
import { useState, useEffect, useRef } from "react"
import { Copy, FolderOpen, X, Check } from "lucide-react"
import { Input } from "../ui/input"
import { Button } from "../ui/button"
import { Textarea } from "../ui/textarea"
import { useTextSource } from "./use-text-source"
export function TextPanes({
  id,
  sourceLabel,
  resultLabel,
  source,
  result,
  change,
  children,
  sourceActions,
  receiveHandoff = true,
  hideResultText,
  resultActions,
}: {
  id: string
  sourceLabel: string
  resultLabel: string
  source: string
  result: string
  change: (s: string) => void
  children?: React.ReactNode
  receiveHandoff?: boolean
  hideResultText?: boolean
  sourceActions?: React.ReactNode
  resultActions?: React.ReactNode
}) {
  const picker = useRef<HTMLInputElement>(null),
    [copied, setCopied] = useState(false)
  const { load, notice, setNotice, cancel } = useTextSource(
    id,
    change,
    receiveHandoff,
  )
  useEffect(() => setCopied(false), [result])
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 1800)
    return () => clearTimeout(timer)
  }, [copied])
  return (
    <>
      {notice && <p role="status">{notice}</p>}
      <div className="editor-panes">
        <section
          className="editor-pane"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            e.stopPropagation()
            void load(e.dataTransfer.files[0])
          }}
        >
          <div className="editor-pane-head">
            <span>{sourceLabel}</span>
            {sourceActions}
            <Input
              type="file"
              className="hidden"
              aria-label="Open a local file"
              ref={picker}
              onChange={(e) => {
                void load(e.target.files?.[0])
                e.target.value = ""
              }}
            />
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="Open file"
              onClick={() => picker.current?.click()}
            >
              <FolderOpen />
            </Button>
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="Clear"
              onClick={() => {
                cancel()
                change("")
                setNotice("")
              }}
            >
              <X />
            </Button>
          </div>
          <Textarea
            aria-label={sourceLabel}
            value={source}
            spellCheck={false}
            onChange={(e) => {
              cancel()
              setNotice("")
              change(e.target.value)
            }}
          />
        </section>
        <section className="editor-pane">
          <div className="editor-pane-head">
            <span>{resultLabel}</span>
            {resultActions}
            <Button
              size="icon-sm"
              variant="ghost"
              data-copy-result
              aria-keyshortcuts="Control+Shift+Enter Meta+Shift+Enter"
              title={copied ? "Copied" : "Copy " + resultLabel.toLowerCase()}
              aria-label={"Copy " + resultLabel.toLowerCase()}
              disabled={!result}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(result)
                  setCopied(true)
                  setNotice("")
                } catch {
                  setNotice(
                    "Clipboard access is unavailable. Select the result to copy it.",
                  )
                }
              }}
            >
              {copied ? <Check /> : <Copy />}
            </Button>
            <span role="status" className="sr-only">
              {copied ? "Copied" : ""}
            </span>
          </div>
          {!hideResultText && (
            <Textarea
              aria-label={resultLabel}
              value={result}
              readOnly
              spellCheck={false}
            />
          )}
          {children}
        </section>
      </div>
    </>
  )
}
