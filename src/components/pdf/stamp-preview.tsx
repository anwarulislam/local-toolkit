"use client"
import { positions } from "@/core/engines/pdf-stamp-specs"
import type { Options } from "@/core"
import { Button } from "../ui/button"
export function StampPreview({
  kind,
  o,
  labels,
  choose,
}: {
  kind: "water" | "number" | "header"
  o: Options
  labels: string[]
  choose: (s: string) => void
}) {
  const pos = String(o.position),
    header = kind === "header",
    water = kind === "water",
    size = Number(o.size),
    margin = Number(o.margin)
  return (
    <section
      aria-label="Stamp preview"
      className={"stamp-preview " + (header ? "stamp-wide" : "")}
    >
      <span>
        {header ? "First page preview" : water ? "Preview" : "Position"}
      </span>
      <div className="stamp-paper" role="group" aria-label="Sample page">
        <div className="stamp-lines" aria-hidden="true">
          {(header
            ? [90, 69, 84, 59, 79, 73]
            : [72, 79, 85, 92, 99, 77, 84, 91, 97, 70, 80, 87]
          ).map((w, i) => (
            <i key={i} style={{ width: w + "%" }} />
          ))}
        </div>
        {water ? (
          <div
            className="stamp-water"
            style={{
              color: String(o.color),
              fontSize: size / 6.12 + "cqw",
              opacity: Number(o.opacity) / 100,
              transform:
                "translate(-50%,-50%) rotate(" + -Number(o.angle) + "deg)",
            }}
          >
            {labels[0]}
          </div>
        ) : (
          <div
            className={
              "stamp-positions " + (header ? "stamp-header-positions" : "")
            }
            style={
              header
                ? {
                    inset: margin / 6.12 + "cqw",
                    fontFamily:
                      o.font === "Mono"
                        ? "monospace"
                        : o.font === "Serif"
                          ? "serif"
                          : "sans-serif",
                  }
                : undefined
            }
          >
            {positions.map((v, i) =>
              header ? (
                <span
                  key={v}
                  style={{
                    color: String(o.color),
                    fontSize: size / 6.12 + "cqw",
                  }}
                >
                  {labels[i]}
                </span>
              ) : (
                <Button
                  key={v}
                  size="sm"
                  variant={v === pos ? "secondary" : "outline"}
                  aria-label={v}
                  aria-pressed={v === pos}
                  onClick={() => choose(v)}
                >
                  {v === pos ? labels[0] : ""}
                </Button>
              ),
            )}
          </div>
        )}
      </div>
      {kind === "number" && (
        <small>{pos} · rotated pages are numbered upright</small>
      )}
    </section>
  )
}
