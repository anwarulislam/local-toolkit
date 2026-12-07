"use client"
import { useState, useRef } from "react"
import { runTool } from "@/core"
import { BenchFrame } from "../bench-frame"
import { Segments } from "../editors/codec-workspace"
import { MenuSelect } from "../menu-select"
import { Input } from "../ui/input"
import { Button } from "../ui/button"
import { Card } from "../ui/card"
import { UnitsPage } from "./units-page"
const ordinary =
    "sin cos tan ( ) asin acos atan ^ sqrt AC ln log ! 7 8 9 pi e mod 4 5 6 abs exp ÷ 1 2 3 Ans × − 0 . + =".split(
      " ",
    ),
  primary =
    "sin cos tan sinh cosh tanh sec csc cot ln log log2 square ^ sqrt abs reciprocal logb ! nCr gcd mod floor sign rand pi e const , % ( ) ± AC 7 8 9 × ÷ 4 5 6 + − 1 2 3 E Ans 0 . =".split(
      " ",
    ),
  inverse: Record<string, string> = {
    sin: "asin",
    cos: "acos",
    tan: "atan",
    sinh: "asinh",
    cosh: "acosh",
    tanh: "atanh",
    sec: "asec",
    csc: "acsc",
    cot: "acot",
    ln: "exp",
    log: "10pow",
    log2: "2pow",
    square: "cube",
    "^": "root",
    sqrt: "cbrt",
    abs: "reciprocal",
    "!": "gamma",
    nCr: "nPr",
    gcd: "lcm",
    floor: "ceil",
    sign: "round",
    pi: "tau",
    e: "phi",
  },
  labels: Record<string, string> = {
    asin: "sin⁻¹",
    acos: "cos⁻¹",
    atan: "tan⁻¹",
    sqrt: "√",
    cbrt: "∛",
    pi: "π",
    tau: "τ",
    phi: "φ",
    square: "x²",
    cube: "x³",
    root: "ʸ√x",
    abs: "|x|",
    reciprocal: "x⁻¹",
    log2: "log₂",
    logb: "logₙ",
    exp: "eˣ",
    gamma: "Γ",
    "!": "n!",
    "^": "xʸ",
    floor: "⌊x⌋",
    ceil: "⌈x⌉",
    E: "×10ˣ",
    "10pow": "10ˣ",
    "2pow": "2ˣ",
  }
export function SciencePage({ id }: { id: string }) {
  return id === "unit-converter" ? <UnitsPage id={id} /> : <Keypad id={id} />
}
function Keypad({ id }: { id: string }) {
  const pro = id.endsWith("pro"),
    [s, S] = useState(""),
    [angle, A] = useState("DEG"),
    [display, D] = useState("Norm"),
    [precision, P] = useState("4"),
    [ans, V] = useState(0),
    [memory, M] = useState(0),
    [out, O] = useState("0"),
    [error, G] = useState(""),
    [history, H] = useState<{ s: string; v: string }[]>([]),
    [second, Q] = useState(false),
    [constants, C] = useState(false),
    input = useRef<HTMLInputElement>(null),
    seq = useRef(0)
  const write = (v: string) => {
    seq.current++
    S(v)
    G("")
  }
  const insert = (v: string) => {
    const i = input.current,
      a = i?.selectionStart ?? s.length,
      b = i?.selectionEnd ?? a
    write(s.slice(0, a) + v + s.slice(b))
    requestAnimationFrame(() => {
      i?.focus()
      i?.setSelectionRange(a + v.length, a + v.length)
    })
  }
  async function calc(expr = s, log = true, mode = display, prec = precision) {
    const ticket = ++seq.current
    try {
      const r = await runTool(id, expr || "0", {
        angle,
        display: mode,
        precision: +prec,
        ans: String(ans),
        memory: String(memory),
      })
      if (ticket !== seq.current) return
      const v = String(r.value)
      O(v)
      G("")
      if (log) {
        V(Number(r.metrics?.number))
        H((p) => [{ s: expr, v }, ...p].slice(0, 80))
        if (!pro) S(v)
      }
    } catch (e) {
      if (ticket === seq.current)
        G(e instanceof Error ? e.message : "Invalid expression.")
    }
  }
  const key = (k: string) => {
    if (k === "=") void calc()
    else if (k === "AC") {
      write("")
      O("0")
    } else if (k === "const") C(!constants)
    else if (k === "±") write(s.startsWith("-") ? s.slice(1) : "-(" + s + ")")
    else if (k === "MR") insert(String(memory))
    else if (k === "MC") M(0)
    else if (["MS", "M+", "M−"].includes(k)) {
      const v = Number(out)
      if (Number.isFinite(v)) M(k === "MS" ? v : memory + (k === "M+" ? v : -v))
    } else {
      const text: Record<string, string> = {
        square: "^2",
        cube: "^3",
        root: "root(",
        reciprocal: "^(-1)",
        E: "*10^",
        nCr: " nCr ",
        nPr: " nPr ",
        mod: " mod ",
        "10pow": "10^(",
        "2pow": "2^(",
        Ans: "Ans",
      }
      insert(
        text[k] ??
          (/^(pi|e|phi|tau|rand|[\d()+.%!^×÷−,])$/.test(k) ? k : k + "("),
      )
    }
  }
  return (
    <BenchFrame
      id={id}
      status={
        error ||
        "Angles in " +
          (angle === "DEG"
            ? "degrees"
            : angle === "RAD"
              ? "radians"
              : "gradians")
      }
    >
      <div className="worksheet-layout">
        <Card className="audio-card">
          <div className="editor-toolbar">
            <Segments
              label="Angle mode"
              choices={pro ? ["DEG", "RAD", "GRAD"] : ["DEG", "RAD"]}
              value={angle}
              change={A}
            />
            {pro && (
              <Segments
                label="Display"
                choices={["Norm", "Fix", "Sci", "Eng"]}
                value={display}
                change={(v) => {
                  D(v)
                  if (s) void calc(s, false, v)
                }}
              />
            )}
            {pro && display !== "Norm" && (
              <MenuSelect
                label="Decimals"
                options={Array.from({ length: 13 }, (_, i) => String(i))}
                value={precision}
                change={(v) => {
                  P(v)
                  if (s) void calc(s, false, display, v)
                }}
              />
            )}
          </div>
          <Input
            ref={input}
            aria-label="Expression"
            value={s}
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => write(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault()
                void calc()
              }
              if (e.key === "Escape") key("AC")
            }}
          />
          <output className="text-right font-mono text-3xl">
            {error || out}
          </output>
          {pro && (
            <div className="flex flex-wrap gap-1">
              <Button
                variant={second ? "default" : "outline"}
                onClick={() => Q(!second)}
              >
                2nd
              </Button>
              {["MC", "MR", "MS", "M+", "M−"].map((k) => (
                <Button key={k} variant="outline" onClick={() => key(k)}>
                  {k}
                </Button>
              ))}
            </div>
          )}
          <div className="grid grid-cols-5 gap-1">
            {(pro ? primary : ordinary).map((base, i) => {
              const k = second && inverse[base] ? inverse[base] : base
              return (
                <Button
                  key={i}
                  variant={k === "=" ? "default" : "outline"}
                  className="relative min-w-0 px-1"
                  onClick={() => key(k)}
                >
                  {pro && inverse[base] && (
                    <small className="absolute right-1 top-0 text-[8px]">
                      {labels[second ? base : inverse[base]] ||
                        (second ? base : inverse[base])}
                    </small>
                  )}
                  {labels[k] || k}
                </Button>
              )
            })}
          </div>
          {constants && (
            <div className="flex flex-wrap gap-1">
              {["pi", "tau", "phi", "e", "c", "g", "h", "NA", "k"].map((v) => (
                <Button
                  variant="outline"
                  key={v}
                  onClick={() => {
                    insert(v)
                    C(false)
                  }}
                >
                  {v}
                </Button>
              ))}
            </div>
          )}
        </Card>
        <Card className="audio-card">
          <h2>History</h2>
          {!history.length && (
            <p>Results appear here. Use Ans to reuse the last result.</p>
          )}
          {history.map((v, i) => (
            <div className="flex items-center justify-between gap-1" key={i}>
              <Button variant="ghost" onClick={() => write(v.s)}>
                {v.s}
              </Button>
              <Button variant="ghost" onClick={() => insert(v.v)}>
                = {v.v}
              </Button>
            </div>
          ))}
        </Card>
      </div>
    </BenchFrame>
  )
}
