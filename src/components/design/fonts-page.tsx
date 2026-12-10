"use client"
import "@fontsource-variable/inter/latin.css"
import { useRef, useState, useEffect } from "react"
import { describeTool, type Options } from "@/core"
import { family, pairCss, fontInfo } from "@/core/engines/font"
import { pairings, stacks } from "@/core/engines/font-specs"
import { useLocalFiles } from "../use-local-images"
import { BenchFrame } from "../bench-frame"
import { FilePicker } from "../file-picker"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { MenuSelect } from "../menu-select"
import { ChoiceRow } from "../inspector"
import { Amount } from "../codes/controls"
import { CopyButton } from "../copy-button"
type Info = Awaited<ReturnType<typeof fontInfo>>
export function FontPage({ id }: { id: string }) {
  const pairing = id === "font-pairing",
    local = useLocalFiles(id, false, "font/,application/"),
    picker = useRef<HTMLInputElement>(null),
    spec = describeTool(id),
    [o, set] = useState<Options>(() =>
      Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
    ),
    [fonts, loaded] = useState<{ file: File; info: Info; face: string }[]>([]),
    [error, fail] = useState(""),
    [mode, M] = useState("Specimen"),
    [text, T] = useState("Sphinx of black quartz, judge my vow."),
    [size, Z] = useState(48),
    [limit, L] = useState(160)
  useEffect(() => {
    let active = true
    const faces: FontFace[] = []
    fail("")
    ;(async () => {
      const list = []
      for (const [i, file] of local.files.entries()) {
        const info = await fontInfo(file),
          face = "toolkit-specimen-" + i,
          font = new FontFace(face, await file.arrayBuffer())
        await font.load()
        if (!active) return
        document.fonts.add(font)
        faces.push(font)
        list.push({ file, info, face })
      }
      if (active) loaded(list)
    })().catch((e) => {
      if (active) fail(String(e))
    })
    return () => {
      active = false
      faces.forEach((f) => document.fonts.delete(f))
    }
  }, [local.files])
  const current = fonts.find((f) => f.file === local.files[local.index]),
    choices = [...Object.keys(stacks), ...fonts.map((f) => f.info.family)],
    stack = (s: string) =>
      fonts.find((f) => f.info.family === s)?.face || family(s),
    css = pairCss(o)
  return (
    <BenchFrame
      id={id}
      status={
        error ||
        local.hint ||
        (pairing
          ? o.heading + " + " + o.body
          : current?.info.family || "Open a font")
      }
    >
      <input
        type="file"
        ref={picker}
        accept={spec.accept}
        multiple
        hidden
        onChange={(e) => {
          local.add(Array.from(e.target.files || []))
          e.target.value = ""
        }}
      />
      <div className="tool-stage">
        {pairing ? (
          <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
            <article
              className="panel"
              style={{
                fontFamily: stack(String(o.body)),
                fontSize: Number(o.size),
                lineHeight: Number(o.height),
              }}
            >
              <small>FIELD NOTES · ISSUE 07</small>
              <h2
                style={{
                  fontFamily: stack(String(o.heading)),
                  fontSize: Number(o.scale) + "em",
                  fontWeight: Number(o.weight),
                  lineHeight: 1.1,
                }}
              >
                The quiet craft of making useful things
              </h2>
              <p>
                A heading catches the eye. A body face carries the reader
                through a longer passage.
              </p>
              <h3
                style={{
                  fontFamily: stack(String(o.heading)),
                  fontWeight: Number(o.weight),
                }}
              >
                Everything, locally
              </h3>
              <p>
                The quick brown fox jumps over the lazy dog. Compare shapes,
                italics, and the spacing of numbers like 0123456789.
              </p>
              <blockquote>
                “Make it work, make it right, make it fast.”
              </blockquote>
            </article>
            <section className="panel">
              {["heading", "body"].map((k) => (
                <MenuSelect
                  key={k}
                  label={k === "heading" ? "Heading font" : "Body font"}
                  value={String(o[k])}
                  options={choices}
                  change={(v) => set({ ...o, [k]: v })}
                />
              ))}
              <Button variant="outline" onClick={() => picker.current?.click()}>
                Load font files
              </Button>
              <div className="toolbar">
                {Object.entries(pairings).map(([k, [heading, body]]) => (
                  <Button
                    variant="outline"
                    size="sm"
                    key={k}
                    onClick={() => set({ ...o, heading, body })}
                  >
                    {k}
                  </Button>
                ))}
              </div>
              {spec.fields.map(
                (f) =>
                  f.type === "number" && (
                    <Amount
                      key={f.key}
                      label={f.label}
                      min={f.min}
                      max={f.max}
                      step={f.step}
                      value={Number(o[f.key])}
                      change={(v) => set({ ...o, [f.key]: v })}
                    />
                  ),
              )}
              <CopyButton label="Copy CSS" text={css} />
              <pre>{css}</pre>
            </section>
          </div>
        ) : !local.files.length ? (
          <FilePicker
            title="Drop font files"
            label="Choose fonts"
            multiple
            accept={spec.accept}
            description="Preview specimens, glyphs and font metadata locally."
            onFiles={local.add}
          />
        ) : (
          <>
            <div className="toolbar">
              <Button onClick={() => picker.current?.click()}>Add</Button>
              {local.files.map((f, i) => (
                <Button
                  variant={i === local.index ? "default" : "outline"}
                  key={i}
                  onClick={() => {
                    local.select(i)
                    L(160)
                  }}
                >
                  {fonts.find((v) => v.file === f)?.info.family || f.name}
                </Button>
              ))}
              <Button
                variant="outline"
                onClick={() => local.remove(local.index)}
              >
                Remove font
              </Button>
            </div>
            {current && (
              <>
                <section className="panel">
                  <label>
                    Preview text
                    <Input value={text} onChange={(e) => T(e.target.value)} />
                  </label>
                  <Amount
                    label="Size (px)"
                    min={8}
                    max={160}
                    value={size}
                    change={Z}
                  />
                  <ChoiceRow
                    label="View"
                    values={["Specimen", "Waterfall", "Glyphs"]}
                    value={mode}
                    set={M}
                  />
                  <div style={{ fontFamily: current.face, fontSize: size }}>
                    {mode === "Specimen" ? (
                      text
                    ) : mode === "Waterfall" ? (
                      [12, 18, 24, 36, 48, 72, 96].map((px) => (
                        <p key={px} style={{ fontSize: px }}>
                          {text}
                        </p>
                      ))
                    ) : (
                      <>
                        {current.info.characters.slice(0, limit).map((n) => (
                          <span key={n} title={"U+" + n.toString(16)}>
                            {String.fromCodePoint(n)}{" "}
                          </span>
                        ))}
                        {limit < current.info.characters.length && (
                          <Button onClick={() => L(limit + 160)}>
                            More glyphs
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </section>
                <section className="panel">
                  <h2>Metadata</h2>
                  {Object.entries(current.info)
                    .filter(([k]) => k !== "characters")
                    .map(([k, v]) => (
                      <p key={k}>
                        <b>{k}</b> {String(v)}
                      </p>
                    ))}
                  <p>
                    {current.file.name} · {current.file.size} bytes
                  </p>
                </section>
              </>
            )}
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
    </BenchFrame>
  )
}
