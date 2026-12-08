"use client"
import { useEffect, useRef, useState } from "react"
import { byId } from "@/catalog"
import { runTool, describeTool, type Options } from "@/core"
import { decodeIcon, paintIcon, validateIcon } from "@/core/engines/icon-kit"
import { icoSizes, iconManifest, snippet } from "@/core/engines/icon-kit-specs"
import { BenchFrame } from "./bench-frame"
import { Inspector } from "./inspector"
import { FilePicker } from "./file-picker"
import { useLocalImages } from "./use-local-images"
import { downloadResult } from "./pdf/use-document"
import { Button } from "./ui/button"
import { Input } from "./ui/input"
import { Checkbox } from "./ui/checkbox"

function Preview({
  options,
  image,
  size,
  mode = "normal",
}: {
  options: Options
  image: ImageBitmap | null
  size: number
  mode?: "normal" | "ios" | "mask"
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current?.getContext("2d")
    if (!ctx) return
    ctx.clearRect(0, 0, size, size)
    ctx.drawImage(paintIcon(options, size, image, mode), 0, 0)
  }, [image, options, size, mode])
  return (
    <figure className="grid justify-items-center gap-2">
      <canvas
        ref={ref}
        width={size}
        height={size}
        className="max-w-full"
        aria-label={size + " pixel icon"}
      />
      <figcaption className="text-muted-foreground text-xs">
        {mode === "ios" ? "iOS · " : mode === "mask" ? "Maskable · " : ""}
        {size}px
      </figcaption>
    </figure>
  )
}
export function IconKitPage({ id }: { id: string }) {
  const spec = describeTool(id),
    defaults = (): Options =>
      Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
    local = useLocalImages(id, true),
    file = local.files[0],
    [options, set] = useState(defaults),
    [open, setOpen] = useState(false),
    [decoded, setDecoded] = useState<{
      file: File
      image?: ImageBitmap
      error?: string
    }>(),
    [busy, setBusy] = useState(false),
    [message, notify] = useState(""),
    text = options.source === "Letter / emoji",
    ico = id === "image-to-ico",
    app = id === "app-icon-generator",
    image = !text && decoded?.file === file ? decoded?.image : null,
    sizes = String(options.sizes || "")
      .split(",")
      .filter(Boolean)
      .map(Number)
  useEffect(() => {
    setOpen(!matchMedia("(max-width:760px)").matches)
  }, [])
  useEffect(() => {
    if (!file) {
      setDecoded(undefined)
      return
    }
    set((o) => ({ ...o, source: "Image" }))
    notify("")
    let active = true,
      bitmap: ImageBitmap | undefined
    decodeIcon(file)
      .then((im) => {
        if (!active) {
          im.close()
          return
        }
        bitmap = im
        setDecoded({ file, image: im })
      })
      .catch(() => {
        if (active)
          setDecoded({
            file,
            error: "Could not read this image. Try a PNG, JPEG or SVG.",
          })
      })
    return () => {
      active = false
      bitmap?.close()
    }
  }, [file])
  function change(key: string, value: Options[string]) {
    notify("")
    set((o) => ({ ...o, [key]: value }))
  }
  let error =
    local.error || (!text && decoded?.file === file ? decoded?.error : "")
  try {
    validateIcon(options)
  } catch (e) {
    error = (e as Error).message
  }
  const ready = !error && (text || !!image)
  async function save() {
    setBusy(true)
    notify("")
    try {
      const result = await runTool(id, text ? "" : file, options)
      downloadResult(result.value, result.mime, result.filename)
      notify("Generated " + result.filename)
    } catch (e) {
      notify(String(e))
    } finally {
      setBusy(false)
    }
  }
  const fields = spec.fields.filter(
    (f) =>
      !["sizes", "color", "bg"].includes(f.key) &&
      (!["text", "weight"].includes(f.key) || text) &&
      (f.key !== "fill" || !text),
  )
  const colors = text ? ["color", "bg"] : ico && !options.fill ? [] : ["bg"]
  return (
    <BenchFrame
      id={id}
      status={
        error ||
        message ||
        local.hint ||
        (busy
          ? "Generating icons…"
          : ready
            ? "Ready to download"
            : file
              ? "Reading image…"
              : "Choose an image or use text")
      }
      commands={
        <>
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => {
              local.clear()
              set(defaults())
              notify("")
            }}
          >
            Start over
          </Button>
          <Button size="sm" disabled={!ready || busy} onClick={save}>
            {ico ? "Download .ico" : "Download ZIP"}
          </Button>
        </>
      }
      inspector={
        <Inspector
          name={byId.get(id)!.name}
          spec={{ ...spec, fields }}
          options={options}
          change={change}
          open={open}
          setOpen={setOpen}
          visual
          wrapControls={(controls) => (
            <>
              {controls}
              {colors.map((k) => {
                const label = k === "bg" ? "Background" : "Text colour"
                return (
                  <div className="side-section grid gap-2" key={k}>
                    <label htmlFor={k}>{label}</label>
                    <div className="flex gap-2">
                      <Input
                        className="w-14"
                        id={k}
                        type="color"
                        value={
                          /^#[0-9a-f]{6}$/i.test(String(options[k]))
                            ? String(options[k])
                            : "#000000"
                        }
                        onChange={(e) => change(k, e.target.value)}
                      />
                      <Input
                        aria-label={label + " hex value"}
                        value={String(options[k])}
                        onChange={(e) => change(k, e.target.value)}
                      />
                    </div>
                  </div>
                )
              })}
              {ico && (
                <fieldset className="side-section">
                  <legend>Sizes in the .ico</legend>
                  <div className="flex flex-wrap gap-3">
                    {icoSizes.map((n) => (
                      <label key={n} className="flex items-center gap-2">
                        <Checkbox
                          checked={sizes.includes(n)}
                          onCheckedChange={(v) =>
                            change(
                              "sizes",
                              (v
                                ? [...sizes, n]
                                : sizes.filter((s) => s !== n)
                              ).join(","),
                            )
                          }
                        />
                        {n}px
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
            </>
          )}
        />
      }
    >
      <div className="tool-stage grid gap-5">
        {!text && !file && (
          <FilePicker
            image
            accept={spec.accept}
            label="Choose icon image"
            title="Start with a logo"
            description="Drop a PNG, JPEG or SVG here. Your image stays on this device."
            onFiles={local.add}
          >
            <Button onClick={() => change("source", "Letter / emoji")}>
              Use a letter or emoji
            </Button>
          </FilePicker>
        )}
        {!text && file && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="break-all">{file.name}</span>
            <Button
              variant="outline"
              onClick={() => {
                local.clear()
                notify("")
              }}
            >
              Choose another image
            </Button>
          </div>
        )}
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
        {ready && (
          <>
            <div className="bg-muted flex min-h-72 flex-wrap items-end justify-center gap-6 rounded-xl p-6">
              {(ico
                ? icoSizes.filter((n) => sizes.includes(n))
                : app
                  ? [48, 96, 192]
                  : [16, 32, 48, 192]
              ).map((n) => (
                <Preview
                  key={n}
                  size={n}
                  options={options}
                  image={image ?? null}
                />
              ))}
              {!ico && (
                <Preview
                  size={180}
                  mode="ios"
                  options={options}
                  image={image ?? null}
                />
              )}
            </div>
            {app ? (
              <p>
                Includes iOS icons up to 1024px, Android launcher icons and a
                512px Play Store icon. iOS icons use a solid background.
              </p>
            ) : (
              !ico &&
              [
                ["HTML links", snippet],
                [
                  "Manifest",
                  iconManifest(String(options.name), String(options.bg)),
                ],
              ].map(([title, body]) => (
                <section key={title} className="min-w-0">
                  <div className="flex items-center justify-between">
                    <h2 className="font-semibold">{title}</h2>
                    <Button
                      variant="outline"
                      size="sm"
                      aria-label={"Copy " + title}
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(body)
                          notify(title + " copied")
                        } catch {
                          notify("Select and copy the code below.")
                        }
                      }}
                    >
                      Copy
                    </Button>
                  </div>
                  <pre className="bg-muted mt-2 overflow-auto rounded-lg p-4 text-xs">
                    {body}
                  </pre>
                </section>
              ))
            )}
          </>
        )}
      </div>
    </BenchFrame>
  )
}
