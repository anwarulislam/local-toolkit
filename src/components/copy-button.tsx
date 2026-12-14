"use client"
import { useEffect, useState } from "react"
import { Copy, Check } from "lucide-react"
import { Button } from "./ui/button"
export function CopyButton({ text, label }: { text: string; label: string }) {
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
        size="icon-sm"
        variant="ghost"
        data-copy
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
