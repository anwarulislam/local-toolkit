"use client"
import { useState, useRef, useEffect } from "react"
import { get, set } from "idb-keyval"
import { strToU8, strFromU8 } from "fflate"
import {
  compileTex,
  texFiles,
  zipProject,
  projectPath,
  type TexFiles,
} from "@/core/engines/latex"
import { initialTex } from "@/core/engines/latex-specs"
import { ToolInput } from "./tool-form"
import { MenuSelect } from "../menu-select"
import { BenchFrame } from "../bench-frame"
import { Button } from "../ui/button"
import { Checkbox } from "../ui/checkbox"
import { Textarea } from "../ui/textarea"
import { downloadResult } from "../pdf/use-document"
import { useObjectUrl } from "../use-image-job"
import { useLocalFile } from "../use-local-file"
type Project = { id: string; name: string; files: TexFiles; main: string }
function project(): Project {
  return {
    id: crypto.randomUUID(),
    name: "Untitled project",
    files: { "main.tex": strToU8(initialTex), "references.bib": strToU8("") },
    main: "main.tex",
  }
}
const snippets: Record<string, string> = {
  Bold: "\\textbf{}",
  Italic: "\\textit{}",
  Section: "\\section{}",
  Bullets: "\\begin{itemize}\n\\item \n\\end{itemize}",
  Numbered: "\\begin{enumerate}\n\\item \n\\end{enumerate}",
  "Inline math": "$ $",
  Equation: "\\begin{equation}\n\n\\end{equation}",
  Figure: "\\includegraphics{}",
  Table: "\\begin{tabular}{ll}\na & b \\\\\n\\end{tabular}",
  Link: "\\href{}{}",
  Citation: "\\cite{}",
  Reference: "\\ref{}",
}
export function LatexPage({ id }: { id: string }) {
  const [p, update] = useState<Project>({
      id: "",
      name: "Untitled project",
      files: { "main.tex": strToU8(initialTex), "references.bib": strToU8("") },
      main: "main.tex",
    }),
    [projects, store] = useState<Project[]>([]),
    [ready, init] = useState(false),
    [showList, list] = useState(false),
    [file, select] = useState("main.tex"),
    [engine, E] = useState("pdflatex"),
    [auto, A] = useState(false),
    [zoom, Z] = useState(100),
    [pdf, result] = useState<Blob>(),
    [log, L] = useState(""),
    [status, S] = useState("Ready"),
    [busy, B] = useState(false),
    [newName, N] = useState(""),
    picker = useRef<HTMLInputElement>(null),
    editor = useRef<HTMLTextAreaElement>(null),
    task = useRef<AbortController | null>(null),
    url = useObjectUrl(pdf),
    local = useLocalFile(id, ".zip,.tex", false)
  const src =
    p.files[file] && /\.(tex|bib|sty|cls|txt|csv)$/i.test(file)
      ? strFromU8(p.files[file])
      : null
  function switchTo(next: Project) {
    task.current?.abort()
    update(next)
    select(next.main)
    result(undefined)
    L("")
    S("Ready")
    list(false)
    B(false)
  }
  useEffect(() => {
    let active = true
    get<Project[]>("toolkit:tex-projects")
      .then((rows) => {
        if (active) {
          store(rows || [])
          switchTo(rows?.[0] || project())
          init(true)
        }
      })
      .catch(() => {
        if (active) {
          switchTo(project())
          init(true)
        }
      })
    return () => {
      active = false
      task.current?.abort()
    }
  }, [])
  useEffect(() => {
    if (!ready) return
    store((prev) => [p, ...prev.filter((q) => q.id !== p.id)])
  }, [p, ready])
  useEffect(() => {
    if (ready && projects.length)
      void set("toolkit:tex-projects", projects).catch(() =>
        S("Browser storage unavailable."),
      )
  }, [projects, ready])
  async function importFiles(incoming: File[]) {
    try {
      const additions: TexFiles = Object.create(null)
      for (const f of incoming) {
        if (/\.zip$/i.test(f.name))
          Object.assign(additions, await texFiles(f, "main.tex"))
        else
          additions[projectPath(f.name)] = new Uint8Array(await f.arrayBuffer())
      }
      const keys = Object.keys(additions)
      if (!keys.length) return
      const isZip = incoming.length === 1 && /\.zip$/i.test(incoming[0].name)
      if (isZip) {
        const main =
          keys.find((k) => k === "main.tex") ||
          keys.find((k) => k.endsWith(".tex"))
        if (!main) throw new Error("No TeX source found in ZIP.")
        switchTo({
          ...project(),
          name: incoming[0].name.replace(/\.zip$/i, ""),
          files: additions,
          main,
        })
      } else {
        update((prev) => ({
          ...prev,
          files: { ...prev.files, ...additions },
          main:
            keys.length === 1 && keys[0].endsWith(".tex") ? keys[0] : prev.main,
        }))
        select(keys[0])
      }
    } catch (e) {
      S(String(e))
    }
  }
  useEffect(() => {
    if (ready && local.file) void importFiles([local.file])
  }, [ready, local.file])
  function write(s: string) {
    update((prev) => ({
      ...prev,
      files: { ...prev.files, [file]: strToU8(s) },
    }))
  }
  async function compile() {
    task.current?.abort()
    const c = new AbortController()
    task.current = c
    B(true)
    S("Loading TeX Live…")
    L("")
    try {
      const r = await compileTex(
        p.files,
        { engine, main: p.main },
        c.signal,
        (v) => {
          if (!c.signal.aborted) S(v)
        },
      )
      if (!c.signal.aborted) {
        result(r.value)
        L(r.metrics.Log)
        S("Compiled")
      }
    } catch (e) {
      if (!c.signal.aborted) {
        L(String(e))
        S("Compile failed")
      }
    } finally {
      if (task.current === c) B(false)
    }
  }
  useEffect(() => {
    if (auto && ready) {
      const timer = setTimeout(() => void compile(), 1000)
      return () => clearTimeout(timer)
    }
  }, [auto, ready, p.files, p.main, engine])
  function insert(v: string) {
    if (src === null || !editor.current) return
    const a = editor.current.selectionStart,
      b = editor.current.selectionEnd,
      selection = src.slice(a, b)
    write(
      src.slice(0, a) +
        (selection ? v.replace("{}", () => "{" + selection + "}") : v) +
        src.slice(b),
    )
    editor.current.focus()
  }
  return (
    <BenchFrame
      id={id}
      status={status}
      commands={
        <>
          <Button variant="outline" onClick={() => list(!showList)}>
            Projects
          </Button>
          <Button variant="outline" onClick={() => switchTo(project())}>
            New
          </Button>
          <Button variant="outline" onClick={() => picker.current?.click()}>
            Import
          </Button>
          <Button
            onClick={() =>
              downloadResult(
                zipProject(p.files),
                "application/zip",
                p.name + ".zip",
              )
            }
          >
            Export ZIP
          </Button>
        </>
      }
    >
      <div className="tool-stage">
        <input
          ref={picker}
          type="file"
          hidden
          multiple
          onChange={(e) => {
            void importFiles(Array.from(e.target.files || []))
            e.target.value = ""
          }}
        />
        {showList && (
          <section className="panel">
            <h2>Projects</h2>
            {projects.map((q) => (
              <Button key={q.id} variant="outline" onClick={() => switchTo(q)}>
                {q.name}
              </Button>
            ))}
          </section>
        )}
        <p>
          The first compile downloads the TeX Live engine (31 MiB) and the
          packages your project needs. Compilation runs in this browser.
        </p>
        <div className="grid gap-3 lg:grid-cols-[13rem_1fr_1fr]">
          <section className="panel">
            <ToolInput
              label="Project name"
              value={p.name}
              change={(name) => update({ ...p, name })}
            />
            <h2>Files</h2>
            {Object.keys(p.files).map((k) => (
              <Button
                key={k}
                variant={file === k ? "default" : "outline"}
                onClick={() => select(k)}
              >
                {k}
              </Button>
            ))}
            <ToolInput label="New filename" value={newName} change={N} />
            <Button
              disabled={!newName}
              onClick={() => {
                try {
                  const k = projectPath(newName)
                  if (Object.hasOwn(p.files, k))
                    throw new Error("File already exists.")
                  update({ ...p, files: { ...p.files, [k]: strToU8("") } })
                  select(k)
                  N("")
                } catch (e) {
                  S(String(e))
                }
              }}
            >
              New file
            </Button>
            <MenuSelect
              label="Main file"
              value={p.main}
              options={Object.keys(p.files).filter((k) => k.endsWith(".tex"))}
              change={(main) => update({ ...p, main })}
            />
            <h3>Outline</h3>
            {[...(src || "").matchAll(/\\(?:sub)*section\{([^}]+)\}/g)].map(
              (m, i) => (
                <Button
                  key={i}
                  variant="ghost"
                  onClick={() => {
                    editor.current?.focus()
                    editor.current?.setSelectionRange(
                      m.index,
                      m.index + m[0].length,
                    )
                  }}
                >
                  {m[1]}
                </Button>
              ),
            )}
          </section>
          <section className="panel">
            <h2>{file}</h2>
            <div className="flex flex-wrap gap-1">
              {Object.entries(snippets).map(([k, v]) => (
                <Button
                  key={k}
                  size="sm"
                  variant="outline"
                  onClick={() => insert(v)}
                >
                  {k}
                </Button>
              ))}
            </div>
            {src !== null ? (
              <Textarea
                ref={editor}
                aria-label="TeX source"
                rows={24}
                value={src}
                onKeyDown={(e) => {
                  if (e.metaKey || e.ctrlKey) {
                    if (e.key === "s") {
                      e.preventDefault()
                      void compile()
                    }
                    if (e.key === "b" || e.key === "i") {
                      e.preventDefault()
                      insert(snippets[e.key === "b" ? "Bold" : "Italic"])
                    }
                  }
                }}
                onChange={(e) => write(e.target.value)}
              />
            ) : (
              <p>Binary file · {p.files[file]?.length} bytes</p>
            )}
          </section>
          <section className="panel">
            <div className="toolbar">
              <Button disabled={busy || !ready} onClick={compile}>
                Compile
              </Button>
              {busy && (
                <Button
                  onClick={() => {
                    task.current?.abort()
                    S("Canceled")
                    B(false)
                  }}
                >
                  Cancel
                </Button>
              )}
              <MenuSelect
                label="TeX engine"
                options={["pdflatex", "xelatex"]}
                value={engine}
                change={E}
              />
              <label>
                <Checkbox checked={auto} onCheckedChange={(v) => A(!!v)} /> Auto
              </label>
            </div>
            {url ? (
              <>
                <input
                  type="range"
                  aria-label="Preview zoom"
                  min="50"
                  max="200"
                  value={zoom}
                  onChange={(e) => Z(+e.target.value)}
                />
                <iframe
                  className="h-[60vh] w-full"
                  src={url + "#zoom=" + zoom}
                  title="Compiled PDF"
                />
                <Button
                  onClick={() =>
                    pdf &&
                    downloadResult(pdf, "application/pdf", "document.pdf")
                  }
                >
                  Download PDF
                </Button>
              </>
            ) : (
              <p>Compile to see your PDF.</p>
            )}
            <details open={status === "Compile failed"}>
              <summary>Raw log</summary>
              <pre className="max-h-72 overflow-auto">{log}</pre>
            </details>
          </section>
        </div>
      </div>
    </BenchFrame>
  )
}
