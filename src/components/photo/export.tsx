"use client"
import { useEffect, useState } from "react"
import { renderPhoto } from "./render"
import type { Photo } from "@/core/engines/photo-model"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../ui/dialog"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { ChoiceRow } from "../inspector"
import { Amount } from "../codes/controls"
import { downloadResult } from "../pdf/use-document"
export function PhotoExport({
  bitmap,
  p,
  name,
  close,
}: {
  bitmap: ImageBitmap
  p: Photo
  name: string
  close: () => void
}) {
  const [format, F] = useState("PNG"),
    [quality, Q] = useState(92),
    [size, S] = useState({ w: p.crop.w, h: p.crop.h }),
    [avif, A] = useState(false),
    [notice, N] = useState(""),
    [render, R] = useState<{ key: string; blob?: Blob; error?: string }>(),
    { w, h } = size,
    key = [format, w, h, quality].join("/"),
    blob = render?.key === key ? render.blob : undefined
  useEffect(() => {
    const probe = new OffscreenCanvas(1, 1)
    if (!probe.getContext("2d")) return
    void probe
      .convertToBlob({ type: "image/avif" })
      .then((b) => A(b.type === "image/avif"))
      .catch(() => {})
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    N("")
    const timer = setTimeout(() => {
      renderPhoto(
        { bitmap, photo: p, width: w, height: h, format, quality },
        controller.signal,
      )
        .then((blob) => {
          if (!controller.signal.aborted) R({ key, blob })
        })
        .catch((e) => {
          if (!controller.signal.aborted) R({ key, error: e.message })
        })
    }, 140)
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [bitmap, p, key, w, h, format, quality])
  function scale(n: number) {
    S({
      w: Math.max(1, Math.round(p.crop.w * n)),
      h: Math.max(1, Math.round(p.crop.h * n)),
    })
  }
  async function copy() {
    try {
      const png =
        format === "PNG"
          ? blob
          : await renderPhoto({
              bitmap,
              photo: p,
              width: w,
              height: h,
              format: "PNG",
              quality: 100,
            })
      if (png)
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": png }),
        ])
      N("Image copied as PNG.")
    } catch {
      N("Clipboard access unavailable. Download the image instead.")
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-auto">
        <DialogHeader>
          <DialogTitle>Export image</DialogTitle>
          <DialogDescription>
            Renders from the original image on this device. Camera and location
            metadata are removed.
          </DialogDescription>
        </DialogHeader>
        <ChoiceRow
          label="Format"
          values={["PNG", "JPEG", "WebP", ...(avif ? ["AVIF"] : [])]}
          value={format}
          set={F}
        />
        {format !== "PNG" && (
          <Amount
            label="Quality"
            min={1}
            max={100}
            value={quality}
            change={Q}
            unit="%"
          />
        )}
        <div className="grid grid-cols-2 gap-3">
          {(["w", "h"] as const).map((k) => (
            <label key={k}>
              {k === "w" ? "Width" : "Height"} (px)
              <Input
                type="number"
                min={1}
                max={16384}
                value={size[k] || ""}
                onChange={(e) => {
                  const value = Number(e.target.value)
                  if (value > 0) scale(value / p.crop[k])
                  else S({ ...size, [k]: 0 })
                }}
              />
            </label>
          ))}
        </div>
        <div className="flex gap-2">
          {[25, 50, 100, 200].map((n) => (
            <Button variant="outline" key={n} onClick={() => scale(n / 100)}>
              {n}%
            </Button>
          ))}
        </div>
        <p role="status">
          {notice ||
            (blob
              ? (blob.size / 1024).toFixed(1) + " KB · " + w + " × " + h
              : render?.key === key
                ? render.error
                : "Rendering…")}
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="outline" disabled={!blob} onClick={copy}>
            Copy
          </Button>
          <Button
            disabled={!blob}
            onClick={() => {
              if (blob) {
                downloadResult(
                  blob,
                  blob.type,
                  name + "." + format.toLowerCase(),
                )
                close()
              }
            }}
          >
            Download
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
