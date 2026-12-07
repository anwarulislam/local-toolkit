"use client"
import { useState, useEffect, useRef } from "react"
import { ArrowUp, ArrowDown, Trash2 } from "lucide-react"
import { BenchFrame } from "../bench-frame"
import { Inspector, ChoiceRow } from "../inspector"
import { Amount } from "../codes/controls"
import { FilePicker } from "../file-picker"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { Checkbox } from "../ui/checkbox"
import { Field, FieldLabel, FieldSet, FieldLegend } from "../ui/field"
import { useLocalImages } from "../use-local-images"
import { useObjectUrl } from "../use-image-job"
import { MediaError } from "../video/use-video"
import { downloadResult } from "../pdf/use-document"
import { describeTool, type Options, type Result } from "@/core"
import { byId } from "@/catalog"
import { imageAccept } from "@/core/engines/gif-specs"
export function LoopField({
  loop,
  change,
}: {
  loop: boolean
  change: (v: boolean) => void
}) {
  return (
    <Field orientation="horizontal">
      <Checkbox
        id="gif-loop"
        checked={loop}
        onCheckedChange={(b) => change(!!b)}
      />
      <FieldLabel htmlFor="gif-loop">Loop forever</FieldLabel>
    </Field>
  )
}
export function GifMakerPage({ id }: { id: string }) {
  const spec = describeTool(id),
    list = useLocalImages(id),
    { files } = list,
    [o, O] = useState<Options>(() =>
      Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
    ),
    change = (k: string, v: string | number | boolean) =>
      O((p) => ({ ...p, [k]: v })),
    [open, P] = useState(true),
    [phase, S] = useState(""),
    [err, E] = useState(""),
    [r, R] = useState<Result>(),
    [index, I] = useState(0),
    [ratio, A] = useState(1),
    input = useRef<HTMLInputElement>(null),
    worker = useRef<Worker | null>(null),
    first = files[0],
    preview = useObjectUrl(files[index % Math.max(1, files.length)]),
    result = useObjectUrl(r?.value as Blob | undefined)
  useEffect(() => {
    if (!first) return
    let alive = true
    createImageBitmap(first)
      .then((b) => {
        if (alive) A(b.height / b.width)
        b.close()
      })
      .catch(() => {
        if (alive) E("Could not open the first frame.")
      })
    return () => {
      alive = false
    }
  }, [first])
  useEffect(() => {
    R(undefined)
    S("")
    E("")
    I(0)
    return () => {
      worker.current?.terminate()
      worker.current = null
    }
  }, [files, o])
  useEffect(() => {
    if (files.length < 2 || r) return
    const t = setInterval(
      () =>
        I((i) =>
          o.loop ? (i + 1) % files.length : Math.min(i + 1, files.length - 1),
        ),
      Number(o.delay),
    )
    return () => clearInterval(t)
  }, [files, r, o])
  function make() {
    if (worker.current) {
      worker.current.terminate()
      worker.current = null
      S("")
      return
    }
    const w = new Worker(new URL("../../core/gif-worker.ts", import.meta.url))
    worker.current = w
    S("Encoding…")
    E("")
    w.onmessage = ({ data }) => {
      if (data.progress) {
        S(data.progress)
        return
      }
      if (data.error) E(data.error)
      else R(data.r)
      w.terminate()
      worker.current = null
      S("")
    }
    w.onerror = () => {
      w.terminate()
      worker.current = null
      E("Could not encode the GIF.")
      S("")
    }
    w.postMessage({ id, input: files, o })
  }
  const dimensions = o.width + "×" + Math.round(Number(o.width) * ratio)
  return (
    <BenchFrame
      id={id}
      visual
      status={
        phase ||
        (files.length
          ? `${files.length} frames · ${dimensions} · ${((files.length * Number(o.delay)) / 1000).toFixed(1)}s`
          : "Add images")
      }
      commands={
        !!files.length && (
          <>
            <Input
              hidden
              type="file"
              multiple
              accept={imageAccept}
              ref={input}
              aria-label="Append frames"
              onChange={(e) => {
                list.add(Array.from(e.target.files || []))
                e.target.value = ""
              }}
            />
            <Button
              size="sm"
              variant="outline"
              onClick={() => input.current?.click()}
            >
              Add frames
            </Button>
            {r && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => downloadResult(r.value, r.mime, r.filename)}
              >
                GIF ({((r.value as Blob).size / 1024).toFixed(1)} KB)
              </Button>
            )}
            <Button size="sm" onClick={make}>
              {phase ? "Cancel" : "Make GIF"}
            </Button>
          </>
        )
      }
      inspector={
        files.length > 0 && (
          <Inspector
            visual
            name={byId.get(id)!.name}
            spec={spec}
            open={open}
            setOpen={P}
            options={o}
            change={change}
            wrapControls={() => (
              <>
                <FieldSet className="side-section">
                  <FieldLegend>Timing</FieldLegend>
                  <Amount
                    label="Frame duration"
                    value={Number(o.delay)}
                    min={20}
                    max={3000}
                    step={10}
                    unit="ms"
                    change={(n) => change("delay", n)}
                  />
                  <LoopField
                    loop={!!o.loop}
                    change={(b) => change("loop", b)}
                  />
                </FieldSet>
                <FieldSet className="side-section">
                  <FieldLegend>Size</FieldLegend>
                  <Amount
                    label="Width"
                    value={Number(o.width)}
                    min={80}
                    max={1200}
                    step={10}
                    unit="px"
                    display={dimensions}
                    change={(n) => change("width", n)}
                  />
                  <ChoiceRow
                    label="Fit"
                    values={["Fit", "Fill"]}
                    value={String(o.fit)}
                    set={(v) => change("fit", v)}
                  />
                  <ChoiceRow
                    label="Colors"
                    values={["64", "128", "256"]}
                    value={String(o.colors)}
                    set={(v) => change("colors", v)}
                  />
                </FieldSet>
                <FieldSet className="side-section">
                  <FieldLegend>Frames · {files.length}</FieldLegend>
                  <ol className="audio-queue">
                    {files.map((f, i) => (
                      <li key={i}>
                        <small>{i + 1}</small>
                        <strong>{f.name}</strong>
                        <Button
                          size="icon-xs"
                          variant="ghost"
                          aria-label={"Move " + f.name + " up"}
                          disabled={!i}
                          onClick={() => list.move(i, i - 1)}
                        >
                          <ArrowUp />
                        </Button>
                        <Button
                          size="icon-xs"
                          variant="ghost"
                          aria-label={"Move " + f.name + " down"}
                          disabled={i === files.length - 1}
                          onClick={() => list.move(i, i + 1)}
                        >
                          <ArrowDown />
                        </Button>
                        <Button
                          size="icon-xs"
                          variant="ghost"
                          aria-label={"Remove " + f.name}
                          onClick={() => list.remove(i)}
                        >
                          <Trash2 />
                        </Button>
                      </li>
                    ))}
                  </ol>
                </FieldSet>
              </>
            )}
          />
        )
      }
    >
      <MediaError error={list.error || err} />
      {!files.length ? (
        <div className="canvas-zone">
          {list.hint && <small>Choose {list.hint} again to continue.</small>}
          <FilePicker
            title="Drop images in order"
            label="Open frames"
            description="Each image becomes a frame of the animated GIF."
            image
            multiple
            accept={imageAccept}
            onFiles={list.add}
          />
        </div>
      ) : (
        <div className="gif-stage">
          <figure>
            {(result || preview) && (
              <img
                alt="Animation preview"
                style={{
                  aspectRatio: 1 / ratio,
                  width: Number(o.width),
                  objectFit: o.fit === "Fill" ? "cover" : "contain",
                }}
                src={result || preview}
              />
            )}
            <figcaption>
              {r
                ? "GIF · " + ((r.value as Blob).size / 1024).toFixed(1) + " KB"
                : "Preview"}
            </figcaption>
          </figure>
        </div>
      )}
    </BenchFrame>
  )
}
