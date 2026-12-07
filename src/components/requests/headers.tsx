"use client"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { Checkbox } from "../ui/checkbox"
import { Textarea } from "../ui/textarea"
import { Segments } from "../editors/codec-workspace"
import { bodyModes, type RequestModel } from "@/core/engines/requests-specs"
export function RequestHeaders({
  v,
  change,
}: {
  v: RequestModel
  change: (v: RequestModel) => void
}) {
  return (
    <div className="grid gap-3">
      <h2>Headers</h2>
      {v.headers.map((h, i) => (
        <div key={i} className="flex items-center gap-2">
          <Checkbox
            aria-label={"Enable header " + (i + 1)}
            checked={h.enabled}
            onCheckedChange={(b) =>
              change({
                ...v,
                headers: v.headers.map((a, j) =>
                  i === j ? { ...a, enabled: !!b } : a,
                ),
              })
            }
          />
          {(["name", "value"] as const).map((k) => (
            <Input
              aria-label={"Header " + (i + 1) + " " + k}
              placeholder={k === "name" ? "Header" : "Value"}
              key={k}
              value={h[k]}
              onChange={(e) =>
                change({
                  ...v,
                  headers: v.headers.map((a, j) =>
                    i === j ? { ...a, [k]: e.target.value } : a,
                  ),
                })
              }
            />
          ))}
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={"Remove header " + (i + 1)}
            onClick={() =>
              change({ ...v, headers: v.headers.filter((_, j) => j !== i) })
            }
          >
            ×
          </Button>
        </div>
      ))}
      <Button
        variant="outline"
        className="w-fit"
        onClick={() =>
          change({
            ...v,
            headers: [...v.headers, { name: "", value: "", enabled: true }],
          })
        }
      >
        Add header
      </Button>
      <Segments
        label="Body type"
        choices={bodyModes}
        value={v.mode}
        change={(mode) => change({ ...v, mode })}
      />
      {v.mode !== "No body" && (
        <Textarea
          aria-label="Request body"
          className="min-h-40 font-mono"
          value={v.body}
          placeholder={
            v.mode === "JSON"
              ? '{ "name": "Ada" }'
              : v.mode === "Form"
                ? "name=Ada&role=editor"
                : "Request body"
          }
          onChange={(e) => change({ ...v, body: e.target.value })}
        />
      )}
      {["GET", "HEAD"].includes(v.method) && v.mode !== "No body" && (
        <small>{v.method} requests omit the body.</small>
      )}
    </div>
  )
}
