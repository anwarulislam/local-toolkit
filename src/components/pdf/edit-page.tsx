"use client"
import { useEffect, useRef, useState } from "react"
import { get, set, del } from "idb-keyval"
import {
  PDFDocument,
  PDFCheckBox,
  PDFTextField,
  PDFDropdown,
  PDFRadioGroup,
} from "pdf-lib"
import { runTool } from "@/core"
import { openPdf, type PdfDoc } from "@/core/engines/pdf-render"
import {
  readEditSource,
  blankPage,
  type EditPage,
  type Mark,
} from "@/core/engines/pdf-edit"
import { BenchFrame } from "../bench-frame"
import { FilePicker } from "../file-picker"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { Checkbox } from "../ui/checkbox"
import { MenuSelect } from "../menu-select"
import { useLocalFiles } from "../use-local-images"
import { downloadResult } from "./use-document"
import { PageThumbnail } from "./layout-preview"
import { EditPaper } from "./edit-paper"
import { RemoveRange } from "./remove-range"
type Source = {
  file: File
  doc: PdfDoc
  form: { name: string; value: string | boolean; choices?: string[] }[]
}
type Recovery = {
  files: File[]
  rows: EditPage[]
  title: string
  author: string
  form: Record<string, string | boolean>
}
const key = "toolkit:pdf-editor:recovery"
export function PdfEditPage({ id }: { id: string }) {
  return id === "pdf-delete-blank" ? (
    <RemoveRange id={id} />
  ) : (
    <Editor id={id} />
  )
}
function Editor({ id }: { id: string }) {
  const redact = id === "pdf-redact",
    editor = id === "pdf-editor",
    local = useLocalFiles(id, redact, "application/pdf,image/"),
    [sources, loaded] = useState<Source[]>([]),
    [history, H] = useState<EditPage[][]>([[]]),
    [step, T] = useState(0),
    rows = history[step] || [],
    [index, I] = useState(0),
    [picked, P] = useState<number[]>([]),
    [editing, edit] = useState(editor || redact),
    [tool, U] = useState(
      redact
        ? "Redact"
        : id === "pdf-sign"
          ? "Signature"
          : id === "pdf-annotate"
            ? "Highlight"
            : "Select",
    ),
    [text, S] = useState(id === "pdf-sign" ? "Your signature" : "Text"),
    [color, C] = useState("#111111"),
    [size, N] = useState(18),
    [image, im] = useState(""),
    [selection, sel] = useState(-1),
    [dpi, D] = useState("150"),
    [flatten, F] = useState(false),
    [zoom, Z] = useState(0.8),
    [query, Q] = useState(""),
    [title, J] = useState(""),
    [author, A] = useState(""),
    [forms, V] = useState<Record<string, string | boolean>>({}),
    [message, M] = useState(""),
    [busy, B] = useState(false),
    [recovery, R] = useState<Recovery>(),
    [keep, K] = useState(true),
    [prefsReady, ready] = useState(false),
    [crop, G] = useState([0, 0, 0, 0])
  const sourceCount = useRef(0),
    model = useRef(rows),
    restore = useRef<Recovery | null>(null),
    drag = useRef(-1),
    picker = useRef<HTMLInputElement>(null),
    markFile = useRef<HTMLInputElement>(null),
    rowsRef = useRef(rows)
  rowsRef.current = rows
  model.current = rows
  function replace(next: EditPage[]) {
    H((prev) => [...prev.slice(0, step + 1), next])
    T(step + 1)
    M("")
  }
  useEffect(() => {
    if (!editor) return
    let active = true
    const enabled =
      localStorage.getItem("toolkit:pdf-recovery-enabled") !== "false"
    K(enabled)
    if (enabled)
      get<Recovery>(key)
        .then((v) => {
          if (active) R(v)
        })
        .catch(() => {})
    ready(true)
    return () => {
      active = false
    }
  }, [editor])
  useEffect(() => {
    if (!editor || !prefsReady) return
    localStorage.setItem("toolkit:pdf-recovery-enabled", String(keep))
    if (!keep) {
      void del(key)
      R(undefined)
      return
    }
    if (!rows.length || sources.length !== local.files.length) return
    const t = setTimeout(
      () =>
        void set(key, {
          files: local.files,
          rows,
          title,
          author,
          form: forms,
        }).catch(() => M("Recovery storage unavailable.")),
      350,
    )
    return () => clearTimeout(t)
  }, [
    editor,
    prefsReady,
    keep,
    rows,
    sources,
    local.files,
    title,
    author,
    forms,
  ])
  useEffect(() => {
    const c = new AbortController(),
      owned: Source[] = []
    loaded([])
    if (!local.files.length) {
      sourceCount.current = 0
      H([[]])
      T(0)
      return
    }
    const oldCount = sourceCount.current
    ;(async () => {
      for (const file of local.files) {
        const pdf = await readEditSource(file),
          fields = pdf
            .getForm()
            .getFields()
            .flatMap((f) => {
              const name = f.getName()
              if (f instanceof PDFTextField)
                return [
                  { name, value: f.getText() || "" } as Source["form"][number],
                ]
              if (f instanceof PDFCheckBox)
                return [{ name, value: f.isChecked() }]
              if (f instanceof PDFDropdown || f instanceof PDFRadioGroup)
                return [
                  {
                    name,
                    value: String(f.getSelected() || ""),
                    choices: f.getOptions(),
                  },
                ]
              return []
            })
        const doc = await openPdf(
          new Blob([Uint8Array.from(await pdf.save())], {
            type: "application/pdf",
          }),
          c.signal,
        )
        if (c.signal.aborted) {
          await doc.loadingTask.destroy()
          return
        }
        owned.push({ file, doc, form: fields })
      }
      if (c.signal.aborted) return
      const base = redact ? [] : model.current,
        added = owned.flatMap((s, i) =>
          i < oldCount && !redact
            ? []
            : Array.from({ length: s.doc.numPages }, (_, n): EditPage => ({
                source: i,
                page: n + 1,
                rotation: 0,
                marks: [],
              })),
        )
      const saved = restore.current
      restore.current = null
      const next = saved ? saved.rows : [...base, ...added]
      sourceCount.current = owned.length
      loaded(owned)
      H([next])
      T(0)
      I((i) => Math.min(i, next.length - 1))
      if (saved) {
        J(saved.title)
        A(saved.author)
        V(saved.form)
      }
    })().catch((e) => {
      if (!c.signal.aborted) M(String(e))
    })
    return () => {
      c.abort()
      owned.forEach((s) => void s.doc.loadingTask.destroy())
    }
  }, [local.files, redact])
  const at = Math.max(0, Math.min(index, rows.length - 1)),
    row = rows[at],
    src = row ? sources[row.source] : undefined,
    m = row?.marks[selection],
    isReady = !!row && sources.length === local.files.length
  const selected = picked.length ? picked : [at]
  function modify(fn: (r: EditPage) => EditPage) {
    replace(rows.map((r, i) => (selected.includes(i) ? fn(r) : r)))
  }
  function marks(list: Mark[]) {
    replace(rows.map((r, i) => (i === at ? { ...r, marks: list } : r)))
  }
  function choose(i: number) {
    I(i)
    sel(-1)
    G(rows[i]?.crop || [0, 0, 0, 0])
  }
  function move(from: number, to: number) {
    if (from < 0 || from >= rows.length || to === from) return
    const next = [...rows]
    next.splice(to, 0, next.splice(from, 1)[0])
    replace(next)
    P([])
    choose(to)
  }
  function groupMove(end: boolean) {
    const a = rows.filter((_, i) => selected.includes(i)),
      b = rows.filter((_, i) => !selected.includes(i))
    replace(end ? [...b, ...a] : [...a, ...b])
    P([])
    choose(end ? b.length : 0)
  }
  async function blank() {
    try {
      if (!local.files.length) {
        const d = await PDFDocument.create()
        d.addPage([595, 842])
        local.add([
          new File([Uint8Array.from(await d.save())], "Blank.pdf", {
            type: "application/pdf",
          }),
        ])
      } else {
        replace([...rows.slice(0, at + 1), blankPage(), ...rows.slice(at + 1)])
        choose(at + 1)
      }
    } catch (e) {
      M(String(e))
    }
  }
  async function save(list = rows) {
    B(true)
    M("")
    try {
      const r = await runTool(id, redact ? local.files[0] : local.files, {
        pages: JSON.stringify(list),
        dpi,
        flatten,
        title,
        author,
        forms: JSON.stringify(forms),
      })
      downloadResult(r.value, r.mime, r.filename)
    } catch (e) {
      M(String(e))
    } finally {
      B(false)
    }
  }
  async function find() {
    if (!query.trim()) return
    B(true)
    try {
      let hits = 0
      const next: EditPage[] = []
      for (const r of rows) {
        const d = sources[r.source]?.doc,
          items: Mark[] = []
        if (d) {
          const p = await d.getPage(r.page),
            v = p.getViewport({ scale: 1 }),
            tc = await p.getTextContent()
          for (const t of tc.items) {
            if (
              !("str" in t) ||
              !t.str.toLowerCase().includes(query.toLowerCase())
            )
              continue
            const [a, b, c, e, x, y] = t.transform,
              len = Math.hypot(a, b) || 1,
              h = Math.max(1, t.height),
              up = Math.hypot(c, e) || 1
            const pts = [
              [-1, -0.23],
              [1, -0.23],
              [-1, 1.05],
              [1, 1.05],
            ].map(([dir, vertical]) =>
              v.convertToViewportPoint(
                x +
                  ((dir < 0 ? -1 : t.width + 1) * a) / len +
                  (vertical * h * c) / up,
                y +
                  ((dir < 0 ? -1 : t.width + 1) * b) / len +
                  (vertical * h * e) / up,
              ),
            )
            const xs = pts.map((pt) =>
                Math.max(0, Math.min(1, pt[0] / v.width)),
              ),
              ys = pts.map((pt) => Math.max(0, Math.min(1, pt[1] / v.height))),
              rx = Math.min(...xs),
              ry = Math.min(...ys),
              w = Math.max(...xs) - rx,
              height = Math.max(...ys) - ry
            if (w > 0 && height > 0) {
              items.push({ kind: "Redact", x: rx, y: ry, w, h: height })
              hits++
            }
          }
        }
        next.push({ ...r, marks: [...r.marks, ...items] })
      }
      if (hits) replace(next)
      M(hits + " matching text runs marked. Review each mark.")
    } catch (e) {
      M(String(e))
    } finally {
      B(false)
    }
  }
  function close() {
    local.clear()
    sel(-1)
    P([])
    I(0)
    M("")
    J("")
    A("")
    V({})
    if (editor) {
      void del(key)
      R(undefined)
    }
  }
  const tools = redact
    ? ["Redact", "Select"]
    : [
        "Select",
        "Text",
        "Replace text",
        "Image",
        "Signature",
        "Highlight",
        "Draw",
        "Line",
        "Rectangle",
        "Ellipse",
        "Comment",
        "Redact",
      ]
  return (
    <BenchFrame
      id={id}
      status={
        message ||
        local.error ||
        (isReady
          ? `Page ${at + 1} of ${rows.length} · ${editing ? tool : "Pages"}`
          : local.files.length
            ? "Opening document…"
            : "Ready")
      }
      commands={
        local.files.length > 0 && (
          <>
            <Button variant="outline" disabled={busy} onClick={close}>
              Close
            </Button>
            {isReady && (
              <Button
                disabled={
                  busy ||
                  (redact && !flatten && !rows.some((r) => r.marks.length))
                }
                onClick={() => save()}
              >
                {redact ? "Export redacted PDF" : "Export PDF"}
              </Button>
            )}
          </>
        )
      }
    >
      <div className="tool-stage">
        <input
          hidden
          type="file"
          ref={picker}
          accept=".pdf,.png,.jpg,.jpeg"
          multiple
          onChange={(e) => {
            local.add(Array.from(e.target.files || []))
            e.target.value = ""
          }}
        />
        {!isReady ? (
          <>
            <FilePicker
              title="Drop a PDF"
              label="Choose PDF"
              description={
                redact
                  ? "Mark regions to permanently remove from the exported PDF."
                  : "Open a document to organize its pages and edit a local copy."
              }
              accept={redact ? ".pdf" : ".pdf,.jpg,.jpeg,.png"}
              multiple={!redact}
              onFiles={local.add}
            />
            {editor && (
              <Button variant="outline" onClick={blank}>
                Start with a blank page
              </Button>
            )}
            {editor && recovery && !local.files.length && (
              <Button
                onClick={() => {
                  restore.current = recovery
                  local.add(recovery.files)
                  R(undefined)
                }}
              >
                Recover saved document
              </Button>
            )}
          </>
        ) : (
          <>
            <div className="toolbar">
              <Button
                variant="outline"
                disabled={at === 0}
                onClick={() => choose(at - 1)}
              >
                Previous page
              </Button>
              <span>
                {at + 1} / {rows.length}
              </span>
              <Button
                variant="outline"
                disabled={at + 1 === rows.length}
                onClick={() => choose(at + 1)}
              >
                Next page
              </Button>
              {!redact && (
                <>
                  <Button variant="outline" onClick={() => edit(!editing)}>
                    {editing ? "Pages" : "Edit page"}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => picker.current?.click()}
                  >
                    Add PDFs or images
                  </Button>
                  <Button variant="outline" onClick={blank}>
                    Blank page
                  </Button>
                </>
              )}
              <Button
                variant="outline"
                disabled={!step}
                onClick={() => T(step - 1)}
              >
                Undo
              </Button>
              <Button
                variant="outline"
                disabled={step >= history.length - 1}
                onClick={() => T(step + 1)}
              >
                Redo
              </Button>
            </div>
            {!editing ? (
              <>
                <section className="panel">
                  <div className="toolbar">
                    {[
                      "Rotate left",
                      "Rotate right",
                      "Duplicate",
                      "Delete",
                      "Move to start",
                      "Move to end",
                      "Reverse",
                      "Extract selected",
                    ].map((action) => (
                      <Button
                        key={action}
                        size="sm"
                        variant="outline"
                        disabled={
                          action === "Delete" && selected.length === rows.length
                        }
                        onClick={() => {
                          if (action.startsWith("Rotate"))
                            modify((r) => ({
                              ...r,
                              rotation:
                                (r.rotation +
                                  (action.endsWith("left") ? 270 : 90)) %
                                360,
                            }))
                          else if (action === "Delete") {
                            replace(
                              rows.filter((_, i) => !selected.includes(i)),
                            )
                            P([])
                            choose(0)
                          } else if (action === "Duplicate") {
                            replace(
                              rows.flatMap((r, i) =>
                                selected.includes(i) ? [r, { ...r }] : [r],
                              ),
                            )
                            P([])
                          } else if (action === "Reverse") {
                            replace([...rows].reverse())
                            P([])
                          } else if (action.startsWith("Move"))
                            groupMove(action.endsWith("end"))
                          else
                            void save(
                              rows.filter((_, i) => selected.includes(i)),
                            )
                        }}
                      >
                        {action}
                      </Button>
                    ))}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => P(rows.map((_, i) => i))}
                    >
                      Select all
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => P([])}>
                      Select none
                    </Button>
                  </div>
                </section>
                <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                  {rows.map((r, i) => (
                    <button
                      key={i}
                      draggable
                      className={
                        "overflow-hidden rounded border p-2 " +
                        (selected.includes(i) ? "ring-2 ring-primary" : "")
                      }
                      aria-label={"Page " + (i + 1)}
                      aria-pressed={selected.includes(i)}
                      onClick={() => {
                        choose(i)
                        P((prev) =>
                          prev.includes(i)
                            ? prev.filter((j) => j !== i)
                            : [...prev, i],
                        )
                      }}
                      onDoubleClick={() => {
                        choose(i)
                        P([i])
                        edit(true)
                      }}
                      onDragStart={() => (drag.current = i)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault()
                        move(drag.current, i)
                        drag.current = -1
                      }}
                    >
                      <div
                        style={{ transform: "rotate(" + r.rotation + "deg)" }}
                      >
                        {sources[r.source] ? (
                          <PageThumbnail
                            doc={sources[r.source].doc}
                            i={r.page}
                          />
                        ) : (
                          <p>Blank</p>
                        )}
                      </div>
                      <span>
                        {i + 1} · {sources[r.source]?.file.name || "Blank"}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="toolbar">
                  <MenuSelect
                    label="Editing tool"
                    value={tool}
                    options={tools}
                    change={(v) => {
                      U(v)
                      sel(-1)
                      if (v === "Signature") S("Your signature")
                      if (v === "Image") markFile.current?.click()
                    }}
                  />
                  <Button
                    variant="outline"
                    onClick={() => Z(Math.max(0.25, zoom - 0.25))}
                  >
                    Zoom out
                  </Button>
                  {Math.round(zoom * 100)}%
                  <Button
                    variant="outline"
                    onClick={() => Z(Math.min(3, zoom + 0.25))}
                  >
                    Zoom in
                  </Button>
                </div>
                <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_17rem]">
                  <div className="overflow-auto rounded bg-muted p-2">
                    <EditPaper
                      doc={src?.doc || null}
                      page={row.page}
                      marks={row.marks}
                      tool={tool}
                      text={text}
                      color={color}
                      size={size}
                      image={image}
                      zoom={zoom}
                      selected={selection}
                      select={sel}
                      change={marks}
                    />
                  </div>
                  <section className="panel">
                    {["Signature", "Text", "Comment", "Replace text"].includes(
                      tool,
                    ) && (
                      <label>
                        {tool === "Signature"
                          ? "Type your signature (clear to draw)"
                          : "Annotation text"}
                        <Input
                          value={text}
                          onChange={(e) => S(e.target.value)}
                        />
                      </label>
                    )}
                    {!redact && (
                      <>
                        <label>
                          Color
                          <Input
                            type="color"
                            value={color}
                            onChange={(e) => C(e.target.value)}
                          />
                        </label>
                        <label>
                          Font size
                          <Input
                            type="number"
                            min={6}
                            max={144}
                            value={size}
                            onChange={(e) =>
                              N(Math.max(6, Math.min(144, +e.target.value)))
                            }
                          />
                        </label>
                      </>
                    )}
                    <input
                      hidden
                      ref={markFile}
                      type="file"
                      accept="image/png,image/jpeg"
                      onChange={(e) => {
                        const f = e.target.files?.[0]
                        if (f) {
                          const reader = new FileReader()
                          reader.onload = () => im(String(reader.result))
                          reader.readAsDataURL(f)
                        }
                        e.target.value = ""
                      }}
                    />
                    {["Image", "Signature"].includes(tool) && (
                      <Button
                        variant="outline"
                        onClick={() => markFile.current?.click()}
                      >
                        Upload {tool.toLowerCase()}
                      </Button>
                    )}
                    {image && (
                      <Button variant="ghost" onClick={() => im("")}>
                        Clear uploaded image
                      </Button>
                    )}
                    <h3>This page · {row.marks.length}</h3>
                    {row.marks.map((mark, i) => (
                      <Button
                        size="sm"
                        variant={i === selection ? "default" : "outline"}
                        key={i}
                        onClick={() => {
                          sel(i)
                          U("Select")
                        }}
                      >
                        {i + 1}. {mark.kind}
                      </Button>
                    ))}
                    {m && (
                      <>
                        <Button
                          variant="outline"
                          onClick={() => {
                            marks(row.marks.filter((_, i) => i !== selection))
                            sel(-1)
                          }}
                        >
                          Remove mark
                        </Button>
                        {m.text !== undefined && (
                          <label>
                            Selected text
                            <Input
                              value={m.text}
                              onChange={(e) =>
                                marks(
                                  row.marks.map((a, i) =>
                                    i === selection
                                      ? { ...a, text: e.target.value }
                                      : a,
                                  ),
                                )
                              }
                            />
                          </label>
                        )}
                      </>
                    )}
                    {(redact || tool === "Redact") && (
                      <>
                        <label>
                          Find &amp; redact
                          <Input
                            aria-label="Text to redact"
                            value={query}
                            onChange={(e) => Q(e.target.value)}
                          />
                        </label>
                        <Button disabled={busy || !query.trim()} onClick={find}>
                          Mark
                        </Button>
                        <MenuSelect
                          label="Resolution of redacted pages"
                          options={["150", "200", "300"]}
                          value={dpi}
                          change={D}
                        />
                        <label>
                          <Checkbox
                            checked={flatten}
                            onCheckedChange={(v) => F(!!v)}
                          />{" "}
                          Flatten every page and remove all selectable text
                        </label>
                      </>
                    )}
                    {editor && (
                      <>
                        <details>
                          <summary>
                            Crop (points trimmed from each edge)
                          </summary>
                          {["Top", "Right", "Bottom", "Left"].map((k, i) => (
                            <label key={k}>
                              {k}
                              <Input
                                type="number"
                                min={0}
                                value={crop[i]}
                                onChange={(e) =>
                                  G(
                                    crop.map((v, j) =>
                                      i === j
                                        ? Math.max(0, +e.target.value)
                                        : v,
                                    ),
                                  )
                                }
                              />
                            </label>
                          ))}
                          <Button
                            onClick={() =>
                              replace(
                                rows.map((r, i) =>
                                  at === i ? { ...r, crop } : r,
                                ),
                              )
                            }
                          >
                            Apply crop
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() =>
                              replace(rows.map((r) => ({ ...r, crop })))
                            }
                          >
                            Apply to all pages
                          </Button>
                        </details>
                        <details>
                          <summary>Document properties</summary>
                          <label>
                            Title
                            <Input
                              value={title}
                              onChange={(e) => J(e.target.value)}
                            />
                          </label>
                          <label>
                            Author
                            <Input
                              value={author}
                              onChange={(e) => A(e.target.value)}
                            />
                          </label>
                        </details>
                        {src?.form.map((f) => {
                          const k = row.source + ":" + f.name,
                            value = forms[k] ?? f.value
                          return (
                            <label key={k}>
                              {f.name}
                              {typeof value === "boolean" ? (
                                <Checkbox
                                  checked={value}
                                  onCheckedChange={(v) =>
                                    V({ ...forms, [k]: !!v })
                                  }
                                />
                              ) : f.choices ? (
                                <MenuSelect
                                  label={f.name}
                                  value={value}
                                  options={f.choices}
                                  change={(v) => V({ ...forms, [k]: v })}
                                />
                              ) : (
                                <Input
                                  value={value}
                                  onChange={(e) =>
                                    V({ ...forms, [k]: e.target.value })
                                  }
                                />
                              )}
                            </label>
                          )
                        })}
                        <label>
                          <Checkbox
                            checked={keep}
                            onCheckedChange={(v) => K(!!v)}
                          />{" "}
                          Recovery copy
                        </label>
                      </>
                    )}
                  </section>
                </div>
              </>
            )}
          </>
        )}
        {message && <p role="status">{message}</p>}
      </div>
    </BenchFrame>
  )
}
