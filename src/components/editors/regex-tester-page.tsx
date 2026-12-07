"use client"
import { useRef, useState } from "react"
import { ChevronDown } from "lucide-react"
import { BenchFrame } from "../bench-frame"
import { Input } from "../ui/input"
import { Textarea } from "../ui/textarea"
import { Toggle } from "../ui/toggle"
import { Button } from "../ui/button"
import { Alert, AlertDescription } from "../ui/alert"
import { useRegex, RegexCheck } from "./regex-controls"
import { useTextSource } from "./use-text-source"
import { patterns } from "@/core/engines/regex-specs"
import type { MatchRow } from "@/core/engines/regex-calc"
import { CopyButton } from "../copy-button"
const sheet = [
  [".", "Any character except newline"],
  ["\\d  \\w  \\s", "Digit, word character or whitespace"],
  ["\\D  \\W  \\S", "Inverse character classes"],
  ["[abc]  [^abc]", "Character set or exclusion"],
  ["a*  a+  a?", "Zero or more, one or more, optional"],
  ["a{2,5}", "Between two and five"],
  ["a*?  a+?", "Lazy quantifiers"],
  ["^  $", "Start and end anchors"],
  ["\\b", "Word boundary"],
  ["(abc)", "Capture group"],
  ["(?<name>abc)", "Named capture"],
  ["(?:abc)", "Non-capturing group"],
  ["(?=a)  (?!a)", "Lookahead"],
  ["(?<=a)  (?<!a)", "Lookbehind"],
  ["$1  $<name>", "Replacement references"],
]
export function RegexTesterPage({ id }: { id: string }) {
  const { source, change, o, update, set, job, status } = useRegex(id),
    [library, L] = useState(id === "regex-library"),
    [guide, G] = useState(false),
    overlay = useRef<HTMLPreElement>(null),
    data = job.result,
    rows: MatchRow[] = JSON.parse(String(data?.metrics?.rows || "[]")),
    file = useTextSource(id, change)
  let at = 0
  const highlight = rows.flatMap((v, i) => {
    const prefix = source.slice(at, v.start)
    at = v.end
    return [prefix, <mark key={i}>{source.slice(v.start, v.end)}</mark>]
  })
  return (
    <BenchFrame
      id={id}
      status={status}
      inspector={
        <aside className="bench-inspector rx-inspector">
          <h2>Matches ({rows.length})</h2>
          {rows.map((v, i) => (
            <section key={i} className="rx-match">
              <div>
                <b>Match {i + 1}</b>
                <small>
                  {v.start}–{v.end}
                </small>
              </div>
              <code>{v.text || "Empty match"}</code>
              {v.groups.map((g, j) => (
                <div key={j}>
                  <small>${j + 1}</small>
                  <code>{g ?? "—"}</code>
                </div>
              ))}
            </section>
          ))}
          <Button
            variant="ghost"
            aria-expanded={library}
            onClick={() => L(!library)}
          >
            Pattern library <ChevronDown />
          </Button>
          {library &&
            patterns.map(([name, pattern, flags]) => (
              <Button
                className="rx-preset"
                key={name}
                variant="ghost"
                onClick={() => set((p) => ({ ...p, pattern, flags }))}
              >
                <b>{name}</b>
                <code>
                  /{pattern}/{flags}
                </code>
              </Button>
            ))}
          <Button
            variant="ghost"
            aria-expanded={guide}
            onClick={() => G(!guide)}
          >
            Cheatsheet <ChevronDown />
          </Button>
          {guide &&
            sheet.map(([v, d]) => (
              <div key={v}>
                <code>{v}</code>
                <small> {d}</small>
              </div>
            ))}
        </aside>
      }
    >
      <div className="editor-workspace">
        <div className="editor-toolbar">
          /
          <Input
            className="max-w-md font-mono"
            aria-label="Regular expression"
            value={String(o.pattern)}
            onChange={(e) => update("pattern", e.target.value)}
            spellCheck={false}
          />
          /{" "}
          <div className="flex">
            {[..."gimsuy"].map((f, i) => (
              <Toggle
                size="sm"
                key={f}
                pressed={String(o.flags).includes(f)}
                title={
                  [
                    "Global",
                    "Ignore case",
                    "Multiline",
                    "Dot all",
                    "Unicode",
                    "Sticky",
                  ][i]
                }
                onPressedChange={(v) =>
                  update(
                    "flags",
                    v ? String(o.flags) + f : String(o.flags).replace(f, ""),
                  )
                }
              >
                {f}
              </Toggle>
            ))}
          </div>
          <RegexCheck
            label="Replace"
            checked={!!o.replace}
            change={(v) => update("replace", v)}
          />
          {!!o.replace && (
            <Input
              className="max-w-64 font-mono"
              aria-label="Replacement"
              value={String(o.replacement)}
              onChange={(e) => update("replacement", e.target.value)}
            />
          )}
        </div>
        {(job.error || file.notice) && (
          <Alert>
            <AlertDescription>{job.error || file.notice}</AlertDescription>
          </Alert>
        )}
        <section
          className="editor-pane"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            void file.load(e.dataTransfer.files[0])
          }}
        >
          <div className="editor-pane-head">
            <span>Test string</span>
            <small>{source.length} chars</small>
          </div>
          <div className="rx-stack">
            <pre aria-hidden ref={overlay}>
              {highlight}
              {source.slice(at)}
              {"\n"}
            </pre>
            <Textarea
              aria-label="Test string"
              value={source}
              onChange={(e) => {
                file.cancel()
                change(e.target.value)
              }}
              onScroll={(e) => {
                if (overlay.current) {
                  overlay.current.scrollTop = e.currentTarget.scrollTop
                  overlay.current.scrollLeft = e.currentTarget.scrollLeft
                }
              }}
              spellCheck={false}
            />
          </div>
        </section>
        {!!o.replace && (
          <section className="editor-pane">
            <div className="editor-pane-head">
              <span>Result</span>
              <CopyButton
                label="Copy result"
                text={String(data?.value || "")}
              />
            </div>
            <Textarea
              aria-label="Result"
              readOnly
              value={String(data?.value || "")}
            />
          </section>
        )}
      </div>
    </BenchFrame>
  )
}
