"use client"
import { useState } from "react"
import { Tabs, TabsList, TabsTrigger } from "./ui/tabs"
import { Card } from "./ui/card"
import { CopyButton } from "./copy-button"
import { Textarea } from "./ui/textarea"
import type { Options, Result } from "@/core"
export function ComposeStage({
  id,
  url,
  r,
  o,
}: {
  id: string
  url: string
  r?: Result
  o: Options
}) {
  const [tab, T] = useState("CSS"),
    meta = r?.metrics
  if (!url) return <small>Rendering preview…</small>
  if (id === "sprite-sheet-generator") {
    const code = String(meta?.[tab] ?? "")
    return (
      <div className="sprite-stage">
        <img alt="Sprite sheet preview" src={url} />
        <Card>
          <header>
            <Tabs value={tab} onValueChange={T}>
              <TabsList>
                {["CSS", "JSON"].map((v) => (
                  <TabsTrigger key={v} value={v}>
                    {v}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
            <CopyButton label={"Copy " + tab} text={code} />
          </header>
          <Textarea readOnly aria-label={tab + " output"} value={code} />
        </Card>
      </div>
    )
  }
  if (id === "image-split")
    return (
      <div className="tile-stage">
        <div
          style={{
            aspectRatio: meta?.Width + " / " + meta?.Height,
            width:
              "min(100cqw, " +
              (100 * Number(meta?.Width || 1)) / Number(meta?.Height || 1) +
              "cqh)",
          }}
        >
          <img alt="Image tiles preview" src={url} />
          <div
            className="tile-overlay"
            style={{
              gridTemplateColumns: "repeat(" + Number(o.cols) + ",1fr)",
              gridTemplateRows: "repeat(" + Number(o.rows) + ",1fr)",
            }}
          >
            {Array.from(
              {
                length: Math.min(
                  400,
                  Math.max(0, Number(o.cols) * Number(o.rows)) || 0,
                ),
              },
              (_, i) => (
                <span key={i}>
                  <b>{i + 1}</b>
                </span>
              ),
            )}
          </div>
        </div>
      </div>
    )
  return (
    <div className="combine-stage">
      <img
        alt={
          id === "contact-sheet"
            ? "Contact sheet preview"
            : "Combined image preview"
        }
        src={url}
      />
    </div>
  )
}
