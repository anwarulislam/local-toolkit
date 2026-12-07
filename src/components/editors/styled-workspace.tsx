"use client"
import { useState, useDeferredValue } from "react"
import { styleText, plainText } from "@/core/engines/styled"
import { styleNames, stylePresets } from "@/core/engines/styled-specs"
import { describeTool } from "@/core/manifest"
import { BenchFrame } from "../bench-frame"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardAction,
} from "../ui/card"
import { Field, FieldLabel } from "../ui/field"
import { Textarea } from "../ui/textarea"
import { CopyButton } from "../copy-button"
import { Segments } from "./codec-workspace"
import { useTextSource } from "./use-text-source"
export function StyledWorkspace({ id }: { id: string }) {
  const featured = stylePresets[id],
    spec = describeTool(id),
    [mode, setMode] = useState(
      id === "fancy-to-plain-text" ? "Back to plain text" : "Style my text",
    ),
    [source, setSource] = useState(spec.example ?? ""),
    [clean, setClean] = useState(spec.example ?? "")
  const plain = mode === "Back to plain text",
    change = plain ? setClean : setSource,
    file = useTextSource(id, change),
    value = useDeferredValue(plain ? clean : source)
  const results = plain
    ? [{ label: "Plain text", text: plainText(value) }]
    : [featured, ...styleNames.filter((s) => s !== featured)].map((label) => ({
        label,
        text: styleText(value, label),
      }))
  return (
    <BenchFrame
      id={id}
      status={
        plain ? "Plain text" : styleNames.length + " styles · copy any line"
      }
    >
      <div
        className="styled-workspace"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          e.stopPropagation()
          void file.load(e.dataTransfer.files[0])
        }}
      >
        <Segments
          label="Mode"
          choices={["Style my text", "Back to plain text"]}
          value={mode}
          change={setMode}
        />
        {file.notice && <p role="status">{file.notice}</p>}
        <Field>
          <FieldLabel htmlFor="styled-source">
            {plain ? "Fancy text to clean up" : "Your text"}
          </FieldLabel>
          <Textarea
            id="styled-source"
            value={plain ? clean : source}
            onChange={(e) => {
              file.cancel()
              change(e.target.value)
            }}
          />
        </Field>
        <div className="grid gap-2">
          {results.map(({ label, text }, i) => (
            <Card
              key={label}
              size="sm"
              className={!i && !plain ? "bg-accent" : ""}
            >
              <CardHeader>
                {!plain && <CardDescription>{label}</CardDescription>}
                <CardTitle className="whitespace-pre-wrap break-words">
                  {text}
                </CardTitle>
                <CardAction>
                  <CopyButton
                    text={text}
                    label={plain ? "Copy" : "Copy " + label}
                  />
                </CardAction>
              </CardHeader>
            </Card>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          These styles use Unicode characters. Some fonts cannot display them,
          and screen readers may pronounce them letter by letter.
        </p>
      </div>
    </BenchFrame>
  )
}
