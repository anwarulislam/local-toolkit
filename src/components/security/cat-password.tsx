import { useState, useEffect, useRef } from "react"
import { Eye, EyeOff, RefreshCw, Cat, ExternalLink } from "lucide-react"
import { runTool } from "@/core"
import { Button } from "../ui/button"
import { CopyButton } from "../copy-button"
import type { createRoom, Trick } from "./cat-room"
import css from "./cat-password.module.css"

const classes = [
  ["upper", "A–Z", "Uppercase"],
  ["lower", "a–z", "Lowercase"],
  ["digits", "0–9", "Digits"],
  ["symbols", "#!?", "Symbols"],
] as const
const tricks: Trick[] = ["Walk", "Portal", "Levitate"]
export function CatPassword() {
  const canvas = useRef<HTMLCanvasElement>(null),
    room = useRef<ReturnType<typeof createRoom> | null>(null),
    [ready, setReady] = useState(false),
    [trick, setTrick] = useState("Shuffle"),
    [password, setPassword] = useState(""),
    [bits, setBits] = useState(0),
    [error, setError] = useState(""),
    [length, setLength] = useState(18),
    [options, setOptions] = useState({
      lower: true,
      upper: true,
      digits: true,
      symbols: true,
    }),
    [hidden, setHidden] = useState(false),
    [sequence, setSequence] = useState(0),
    request = useRef(0),
    pendingTrick = useRef<Trick | null>(null)
  useEffect(() => {
    const context = canvas.current?.getContext("webgl2", {
      antialias: true,
      powerPreference: "low-power",
    })
    if (!context) return
    let live = true
    void import("./cat-room")
      .then(({ createRoom }) => {
        if (!live || !canvas.current) return
        room.current = createRoom(canvas.current, context)
        if (pendingTrick.current) room.current.play(pendingTrick.current)
        setReady(true)
      })
      .catch(() => {
        if (live) setReady(false)
      })
    return () => {
      live = false
      room.current?.dispose()
      room.current = null
    }
  }, [])
  function reset() {
    request.current++
    setPassword("")
    setError("")
  }
  async function generate() {
    const ticket = ++request.current
    setError("")
    try {
      const r = await runTool("password-generator", "", { ...options, length })
      if (ticket !== request.current) return
      setPassword(String(r.value))
      setBits(Number(r.metrics?.["Entropy per value (bits)"]))
      setSequence((n) => n + 1)
      pendingTrick.current =
        tricks.find((t) => t === trick) ??
        tricks[crypto.getRandomValues(new Uint8Array(1))[0] % tricks.length]
      room.current?.play(pendingTrick.current)
    } catch (e) {
      if (ticket === request.current)
        setError(
          e instanceof Error ? e.message : "Could not generate a password.",
        )
    }
  }
  return (
    <section className="@container min-w-0">
      <div className={css.room}>
        <canvas
          aria-hidden="true"
          ref={canvas}
          className={css.scene}
          style={{ visibility: ready ? "visible" : "hidden" }}
        />
        {!ready && (
          <div
            aria-hidden="true"
            key={sequence}
            className={css.fallback}
            data-playing={sequence > 0}
          >
            <Cat size={62} />
          </div>
        )}
        <div className={css.monitor}>
          <header>
            <label className="flex items-center gap-1.5">
              <Cat size={16} />
              <select
                aria-label="Cat animation"
                value={trick}
                onChange={(e) => setTrick(e.target.value)}
              >
                {["Shuffle", ...tricks].map((t) => (
                  <option key={t} value={t}>
                    cat://{t.toLowerCase()}
                  </option>
                ))}
              </select>
            </label>
            <span>{password ? bits + " bits" : "Ready"}</span>
          </header>
          <div className={css.controls}>
            <div role="group" aria-label="Character sets" className={css.sets}>
              {classes.map(([key, short, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-label={label}
                  title={label}
                  aria-pressed={options[key]}
                  disabled={
                    options[key] &&
                    Object.values(options).filter(Boolean).length === 1
                  }
                  onClick={() => {
                    reset()
                    setOptions((old) => ({ ...old, [key]: !old[key] }))
                  }}
                >
                  {short}
                </button>
              ))}
            </div>
            <div className={css.result}>
              <output
                className={css.value}
                data-long={length > 28 && !!password}
                key={sequence}
                data-generated={!!password}
              >
                {error ||
                  (!password
                    ? "Pspsps"
                    : hidden
                      ? "•".repeat(length)
                      : password)}
              </output>
              <div className="flex flex-wrap items-center justify-center gap-1">
                <CopyButton label="Copy password" text={password} />
                <Button
                  size="icon-sm"
                  aria-label={hidden ? "Show password" : "Hide password"}
                  variant="ghost"
                  onClick={() => setHidden(!hidden)}
                >
                  {hidden ? <Eye /> : <EyeOff />}
                </Button>
                <Button
                  className={css.generate}
                  onClick={() => void generate()}
                >
                  <RefreshCw />
                  Generate
                </Button>
              </div>
            </div>
            <label className={css.length}>
              Length
              <input
                type="range"
                aria-label="Password length"
                min={8}
                max={48}
                value={length}
                onChange={(e) => {
                  reset()
                  setLength(e.target.valueAsNumber)
                }}
              />
              {length}
            </label>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 text-xs text-muted-foreground">
        <p>Generated on this device. The cat is here for fun.</p>
        <a
          href="https://www.catpassword.com/"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 underline underline-offset-4"
        >
          Inspired by Cat Password · nickwn <ExternalLink size={12} />
        </a>
      </div>
    </section>
  )
}
