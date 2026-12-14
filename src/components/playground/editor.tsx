"use client"
import { useEffect, useRef } from "react"
import { EditorView, basicSetup } from "codemirror"
import { Compartment } from "@codemirror/state"
import { html } from "@codemirror/lang-html"
import { css } from "@codemirror/lang-css"
import { javascript } from "@codemirror/lang-javascript"
export function SourceEditor({
  lang,
  value,
  change,
  run,
}: {
  lang: string
  value: string
  change: (s: string) => void
  run: () => void
}) {
  const root = useRef<HTMLDivElement>(null),
    view = useRef<EditorView | null>(null),
    initial = useRef(value),
    ref = useRef(change),
    comp = useRef(new Compartment())
  ref.current = change
  useEffect(() => {
    if (!root.current) return
    const v = new EditorView({
      parent: root.current,
      doc: initial.current,
      extensions: [
        basicSetup,
        EditorView.lineWrapping,
        comp.current.of([]),
        EditorView.theme({
          "&": {
            height: "100%",
            background: "var(--background)",
            color: "var(--foreground)",
          },
          ".cm-content": { caretColor: "var(--foreground)" },
          ".cm-scroller": {
            overflow: "auto",
            fontFamily: "var(--font-mono), monospace",
          },
          ".cm-gutters": {
            background: "var(--muted)",
            color: "var(--muted-foreground)",
            border: "none",
          },
          ".cm-activeLine,.cm-activeLineGutter": {
            background: "color-mix(in srgb, var(--primary) 9%, transparent)",
          },
        }),
        EditorView.updateListener.of((u) => {
          if (u.docChanged) ref.current(u.state.doc.toString())
        }),
      ],
    })
    view.current = v
    return () => {
      v.destroy()
      view.current = null
    }
  }, [])
  useEffect(() => {
    view.current?.dispatch({
      effects: comp.current.reconfigure([
        lang === "HTML" ? html() : lang === "CSS" ? css() : javascript(),
        EditorView.contentAttributes.of({
          "aria-label": lang + " code",
          spellcheck: "false",
        }),
      ]),
    })
  }, [lang])
  useEffect(() => {
    const v = view.current
    if (v && v.state.doc.toString() !== value)
      v.dispatch({
        changes: { from: 0, to: v.state.doc.length, insert: value },
      })
  }, [value])
  return (
    <div
      ref={root}
      className="h-full min-h-80 min-w-0"
      onKeyDownCapture={(e) => {
        // CodeMirror normally handles this chord by inserting a blank line.
        if (
          e.key !== "Enter" ||
          e.metaKey === e.ctrlKey ||
          e.altKey ||
          e.shiftKey ||
          e.nativeEvent.isComposing ||
          e.defaultPrevented
        )
          return
        e.preventDefault()
        e.stopPropagation()
        if (!e.repeat) run()
      }}
    />
  )
}
