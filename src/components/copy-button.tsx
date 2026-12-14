"use client"
import { useEffect, useState } from "react"
import { Copy, Check } from "lucide-react"
import { Button } from "./ui/button"
export function CopyButton({
  text,
  label,
  result = false,
}: {
  text: string
  label: string
  result?: boolean
}) {
  const [state, setState] = useState<"idle" | "done" | "error">("idle")
  useEffect(() => setState("idle"), [text])
  useEffect(() => {
    if (state !== "done") return
    const timer = setTimeout(() => setState("idle"), 1800)
    return () => clearTimeout(timer)
  }, [state])
  return (
    <>
      <Button
        size={result ? "sm" : "icon-sm"}
        variant="ghost"
        data-copy
        data-copy-result={result || undefined}
        aria-keyshortcuts={
          result ? "Control+Shift+Enter Meta+Shift+Enter" : undefined
        }
        aria-label={label}
        disabled={!text}
        title={state === "done" ? "Copied" : label}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text)
            setState("done")
          } catch {
            setState("error")
          }
        }}
      >
        {state === "done" ? <Check /> : <Copy />}
        {result && (state === "done" ? "Copied" : label)}
      </Button>
      <span role="status" className={state === "error" ? "text-xs" : "sr-only"}>
        {state === "done"
          ? "Copied"
          : state === "error"
            ? "Select the text to copy it."
            : ""}
      </span>
    </>
  )
}
