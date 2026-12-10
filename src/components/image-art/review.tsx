"use client"
import { useState, useMemo, useEffect, useRef } from "react"
import { useLocalImages } from "../use-local-images"
import { useObjectUrl } from "../use-image-job"
import { useToolPreview } from "../use-tool-preview"
import { BenchFrame } from "../bench-frame"
import { FilePicker } from "../file-picker"
import { ChoiceRow } from "../inspector"
import { Compare } from "../compare"
import { Button } from "../ui/button"
import { Amount } from "../codes/controls"
import { downloadResult } from "../pdf/use-document"
import { AreaStage } from "./areas"
import type { Area } from "@/core/engines/image-review"
const noOptions = {}
export function ImageReviewPage({ id }: { id: string }) {
  const viewer = id === "image-viewer",
    compare = id === "image-compare",
    mask = !viewer && !compare,
    local = useLocalImages(id, mask),
    files = local.files,
    file = files[local.index],
    url = useObjectUrl(file),
    second = useObjectUrl(files[1]),
    first = useObjectUrl(files[0]),
    [mode, setMode] = useState(
      mask ? (id === "image-pixelate" ? "Pixelate" : "Blur") : "Slider",
    ),
    [strength, setStrength] = useState(15),
    [history, record] = useState<Area[][]>([[]]),
    [at, seek] = useState(0),
    [sel, select] = useState(-1),
    [zoom, scale] = useState(0),
    [bg, background] = useState("Checker"),
    [size, measure] = useState(""),
    [notice, tell] = useState(""),
    areaRef = useRef<HTMLDivElement>(null),
    picker = useRef<HTMLInputElement>(null),
    pan = useRef<{ x: number; y: number; left: number; top: number } | null>(
      null,
    )
  const areas = history[at],
    options = useMemo(
      () => (mask ? { areas: JSON.stringify(areas) } : noOptions),
      [areas, mask],
    ),
    job = useToolPreview(
      id,
      mask ? file || null : compare && files.length === 2 ? files : null,
      options,
    ),
    output = useObjectUrl(
      job?.result?.value instanceof Blob ? job.result.value : null,
    )
  const update = (v: Area[]) => {
    record([...history.slice(0, at + 1), v])
    seek(at + 1)
  }
  useEffect(() => {
    record([[]])
    seek(0)
    select(-1)
    scale(0)
  }, [file])
  useEffect(() => {
    if (!viewer || !files.length) return
    const press = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input,textarea,[role=dialog]"))
        return
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault()
        local.select(
          (local.index + (e.key === "ArrowLeft" ? -1 : 1) + files.length) %
            files.length,
        )
      }
    }
    window.addEventListener("keydown", press)
    return () => window.removeEventListener("keydown", press)
  }, [local, viewer, files.length])
  function add(next: File[]) {
    if (compare && next.length + files.length > 2) {
      tell("Choose exactly two images.")
      return
    }
    tell("")
    local.add(next)
  }
  const ready = compare ? files.length === 2 : !!file
  return (
    <BenchFrame
      id={id}
      status={
        notice ||
        local.error ||
        job?.error ||
        (viewer && file
          ? `${local.index + 1} / ${files.length} · ${file.name} · ${size}`
          : compare
            ? String(
                job?.result?.metrics?.["Changed pixels"] || "Choose two images",
              )
            : areas.length + " areas hidden")
      }
      commands={
        <>
          {!!files.length && (
            <Button
              variant="outline"
              onClick={() => {
                local.clear()
                tell("")
              }}
            >
              {compare ? "Reset" : "Close"}
            </Button>
          )}
          {viewer && file && (
            <Button onClick={() => picker.current?.click()}>Add</Button>
          )}
          {compare && ready && (
            <Button onClick={() => local.move(0, 1)}>Swap</Button>
          )}
          {mask && file && (
            <>
              <Button
                variant="outline"
                disabled={!at}
                onClick={() => seek(at - 1)}
              >
                Undo
              </Button>
              <Button
                variant="outline"
                disabled={at + 1 >= history.length}
                onClick={() => seek(at + 1)}
              >
                Redo
              </Button>
              <Button
                disabled={!job?.result || !areas.length}
                onClick={() =>
                  job?.result &&
                  downloadResult(
                    job.result.value,
                    job.result.mime,
                    job.result.filename,
                  )
                }
              >
                Export
              </Button>
            </>
          )}
        </>
      }
    >
      <div className="tool-stage">
        <input
          hidden
          multiple
          type="file"
          ref={picker}
          accept="image/*"
          onChange={(e) => {
            add(Array.from(e.target.files || []))
            e.target.value = ""
          }}
        />
        {!ready ? (
          <FilePicker
            image
            multiple={!mask}
            title={
              compare
                ? files.length
                  ? "Choose the second image"
                  : "Drop two images"
                : "Drop an image"
            }
            label="Choose images"
            description={
              compare
                ? "Compare the original and changed images."
                : "Open local images to start."
            }
            accept="image/*"
            onFiles={add}
          />
        ) : viewer ? (
          <>
            <div className="toolbar">
              <Button
                variant="outline"
                onClick={() => scale(Math.max(10, (zoom || 100) - 25))}
              >
                Zoom out
              </Button>
              <Button variant="outline" onClick={() => scale(100)}>
                100%
              </Button>
              <Button
                variant="outline"
                onClick={() => scale(Math.min(800, (zoom || 100) + 25))}
              >
                Zoom in
              </Button>
              <Button variant="outline" onClick={() => scale(0)}>
                Fit
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  areaRef.current
                    ?.requestFullscreen()
                    .catch(() => tell("Fullscreen unavailable."))
                }
              >
                Full screen
              </Button>
              <ChoiceRow
                label="Background"
                values={["Checker", "Light", "Dark"]}
                value={bg}
                set={background}
              />
            </div>
            <div
              ref={areaRef}
              className="h-[60vh] overflow-auto touch-none"
              style={{
                background:
                  bg === "Dark"
                    ? "#222"
                    : bg === "Light"
                      ? "white"
                      : "repeating-conic-gradient(#ccc 0 25%,white 0 50%) 0/20px 20px",
              }}
              onPointerDown={(e) => {
                pan.current = {
                  x: e.clientX,
                  y: e.clientY,
                  left: e.currentTarget.scrollLeft,
                  top: e.currentTarget.scrollTop,
                }
                e.currentTarget.setPointerCapture(e.pointerId)
              }}
              onPointerMove={(e) => {
                if (pan.current)
                  e.currentTarget.scrollTo(
                    pan.current.left + pan.current.x - e.clientX,
                    pan.current.top + pan.current.y - e.clientY,
                  )
              }}
              onPointerUp={() => (pan.current = null)}
              onPointerCancel={() => (pan.current = null)}
            >
              <img
                src={url}
                alt={file.name}
                draggable={false}
                onLoad={(e) =>
                  measure(
                    e.currentTarget.naturalWidth +
                      " × " +
                      e.currentTarget.naturalHeight,
                  )
                }
                style={
                  zoom
                    ? {
                        width: (Number(size.split(" ")[0]) * zoom) / 100,
                        maxWidth: "none",
                      }
                    : { width: "100%", height: "100%", objectFit: "contain" }
                }
              />
            </div>
            <div className="toolbar">
              {files.map((f, i) => (
                <Button
                  key={i}
                  variant={i === local.index ? "default" : "outline"}
                  onClick={() => local.select(i)}
                >
                  {f.name}
                </Button>
              ))}
            </div>
          </>
        ) : compare ? (
          <>
            <ChoiceRow
              label="View"
              values={["Slider", "Side by side", "Difference"]}
              value={mode}
              set={setMode}
            />
            {mode === "Slider" ? (
              <Compare source={first} output={second} label="B" />
            ) : mode === "Side by side" ? (
              <div className="grid grid-cols-2 gap-3">
                <img alt="A" src={first} />
                <img alt="B" src={second} />
              </div>
            ) : (
              output && <img alt="Pixel differences" src={output} />
            )}
          </>
        ) : (
          <>
            <ChoiceRow
              label="Tool"
              values={["Select", "Blur", "Pixelate", "Black box"]}
              value={mode}
              set={setMode}
            />
            <AreaStage
              src={output || url}
              areas={areas}
              mode={mode}
              strength={strength}
              change={update}
              selected={sel}
              select={select}
            />
            <section className="panel">
              <Amount
                label="Strength"
                min={1}
                max={100}
                value={areas[sel]?.strength ?? strength}
                change={(n) => {
                  setStrength(n)
                  if (areas[sel])
                    update(
                      areas.map((r, i) =>
                        i === sel ? { ...r, strength: n } : r,
                      ),
                    )
                }}
              />
              <h3>Areas ({areas.length})</h3>
              {areas.map((r, i) => (
                <div className="toolbar" key={i}>
                  <Button
                    variant={sel === i ? "default" : "outline"}
                    onClick={() => {
                      select(i)
                      setMode("Select")
                    }}
                  >
                    {i + 1}. {r.mode}
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      update(areas.filter((_, j) => i !== j))
                      select(-1)
                    }}
                  >
                    Remove
                  </Button>
                </div>
              ))}
            </section>
          </>
        )}
      </div>
    </BenchFrame>
  )
}
