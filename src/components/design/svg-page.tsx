"use client"
import { useState, useEffect, useMemo } from "react"
import { describeTool, type Options } from "@/core"
import { useTextSource } from "../editors/use-text-source"
import { useObjectUrl } from "../use-image-job"
import { ChoiceRow, Inspector } from "../inspector"
import { BenchFrame } from "../bench-frame"
import { FilePicker } from "../file-picker"
import { Button } from "../ui/button"
import { Textarea } from "../ui/textarea"
import { CopyButton } from "../copy-button"
import { downloadResult } from "../pdf/use-document"
import type { inspectSvg } from "@/core/engines/svg"
export function SvgPage({ id }: { id: string }) {
  const spec = describeTool(id),
    [s, edit] = useState(""),
    source = useTextSource(id, edit),
    [view, setView] = useState(id === "svg-optimizer" ? "Code" : "Preview"),
    [bg, setBg] = useState("Transparent"),
    [open, panel] = useState(true),
    [o, set] = useState<Options>(() =>
      Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
    ),
    [reply, done] = useState<{
      s: string
      o: Options
      r?: ReturnType<typeof inspectSvg>
      error?: string
    }>(),
    [error, fail] = useState("")
  useEffect(() => {
    if (!s) return
    let active = true
    const timer = setTimeout(async () => {
      try {
        const { inspectSvg } = await import("@/core/engines/svg")
        if (active) done({ s, o, r: inspectSvg(s, o) })
      } catch (e) {
        if (active) done({ s, o, error: String(e) })
      }
    }, 100)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [s, o])
  const current = s && reply?.s === s && reply.o === o ? reply : undefined,
    r = current?.r,
    url = useObjectUrl(
      useMemo(
        () => (r ? new Blob([r.svg], { type: "image/svg+xml" }) : null),
        [r],
      ),
    )
  async function png() {
    if (!r) return
    try {
      const { svgPng } = await import("@/core/engines/svg")
      downloadResult(await svgPng(r.svg, o), "image/png", "image.png")
    } catch (e) {
      fail(String(e))
    }
  }
  return (
    <BenchFrame
      id={id}
      status={
        source.notice ||
        current?.error ||
        error ||
        (r
          ? r.elements + " elements · " + r.bytes + " bytes"
          : "Drop an SVG file")
      }
      commands={
        s && (
          <>
            <Button
              variant="outline"
              onClick={() => {
                edit("")
                fail("")
              }}
            >
              Close
            </Button>
            <CopyButton label="Copy SVG" text={r?.svg || ""} />
            <Button
              disabled={!r}
              onClick={() =>
                r && downloadResult(r.svg, "image/svg+xml", "image.svg")
              }
            >
              Export SVG
            </Button>
          </>
        )
      }
      inspector={
        !!s && (
          <Inspector
            name="Inspect and optimize"
            spec={spec}
            open={open}
            setOpen={panel}
            options={o}
            change={(k, v) => set({ ...o, [k]: v })}
            summary={
              r && (
                <div className="p-3">
                  <h2>Inspect</h2>
                  <p>
                    {r.width} × {r.height} · viewBox {r.viewBox || "—"}
                  </p>
                  <details>
                    <summary>Element breakdown</summary>
                    {Object.entries(r.counts).map(([k, n]) => (
                      <p key={k}>
                        {k} · {n}
                      </p>
                    ))}
                  </details>
                </div>
              )
            }
          />
        )
      }
    >
      <div className="tool-stage">
        {!s && (
          <FilePicker
            label="Open SVG"
            title="Drop an SVG file"
            description="Or paste SVG markup below."
            accept=".svg,image/svg+xml"
            onFiles={(f) => source.load(f[0])}
          />
        )}
        {s && (
          <ChoiceRow
            label="View"
            value={view}
            values={["Preview", "Code"]}
            set={setView}
          />
        )}
        {(!s || view === "Code" || current?.error) && (
          <label>
            Original SVG
            <Textarea
              aria-label="Paste SVG markup"
              rows={9}
              value={s}
              onChange={(e) => edit(e.target.value)}
            />
          </label>
        )}
        {r && (
          <>
            {view === "Code" ? (
              <label>
                Optimized SVG
                <Textarea readOnly rows={9} value={r.svg} />
              </label>
            ) : (
              <>
                <ChoiceRow
                  label="Background"
                  value={bg}
                  values={["Transparent", "Light", "Dark"]}
                  set={setBg}
                />
                <div
                  className="grid min-h-56 place-items-center"
                  style={{
                    background:
                      bg === "Light"
                        ? "white"
                        : bg === "Dark"
                          ? "#27272a"
                          : undefined,
                  }}
                >
                  <img
                    alt="Sanitized SVG preview"
                    className="max-h-[55vh]"
                    src={url}
                  />
                </div>
              </>
            )}
            <p>
              {new Blob([s]).size} B original · {r.bytes} B optimized and
              sanitized
            </p>
            <Button onClick={png}>Download PNG</Button>
          </>
        )}
        {(current?.error || error) && (
          <p role="alert">{current?.error || error}</p>
        )}
      </div>
    </BenchFrame>
  )
}
