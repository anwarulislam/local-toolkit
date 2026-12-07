"use client"
import { useCallback, useEffect, useState, useRef } from "react"
import Link from "next/link"
import { BenchFrame } from "../bench-frame"
import { clockIds } from "@/core/engines/clocks-specs"
import { clockView, splitLaps } from "@/core/engines/clocks"
import { describeTool, type Options } from "@/core"
import { Button } from "../ui/button"
import { Card } from "../ui/card"
import { Kbd } from "../ui/kbd"
import { Checkbox } from "../ui/checkbox"
import { Input } from "../ui/input"
import { Field, FieldLabel } from "../ui/field"
import { CopyButton } from "../copy-button"
import { Table, TableBody, TableCell, TableRow } from "../ui/table"
const names = ["Stopwatch", "Timer", "Pomodoro"]
export function ClockPage({ id }: { id: string }) {
  const stop = id === "stopwatch",
    timer = id === "timer",
    pomo = id === "pomodoro-timer",
    spec = describeTool(id),
    [o, O] = useState<Options>(() =>
      Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
    ),
    [held, H] = useState(0),
    [start, S] = useState<number | null>(null),
    [t, T] = useState(0),
    [times, L] = useState<number[]>([]),
    [audioError, A] = useState(""),
    [dirty, D] = useState(false),
    audio = useRef<AudioContext | null>(null),
    previous = useRef(0),
    running = start !== null,
    ms = held + (start === null ? 0 : Math.max(0, t - start)),
    v = clockView(id, o, ms)
  const elapsed = () =>
    held + (start === null ? 0 : Math.max(0, performance.now() - start))
  const reset = useCallback(() => {
    H(0)
    S(null)
    L([])
    previous.current = 0
    D(false)
  }, [])
  function enableSound() {
    try {
      if (!audio.current) audio.current = new AudioContext()
      void audio.current
        .resume()
        .catch(() => A("Sound is unavailable in this browser."))
    } catch {
      A("Sound is unavailable in this browser.")
    }
  }
  function toggle() {
    if (timer && !Number(o.minutes) && !Number(o.seconds)) return
    if (running) {
      H(elapsed())
      S(null)
    } else {
      if (!stop && o.sound) enableSound()
      if (v.done) {
        H(0)
        previous.current = 0
      }
      const n = performance.now()
      S(n)
      T(n)
      D(true)
    }
  }
  function lap() {
    if (running && times.length < 10000) L((a) => [...a, elapsed()])
  }
  useEffect(() => {
    if (!running) return
    const tick = () => T(performance.now()),
      i = setInterval(tick, stop ? 30 : 150)
    document.addEventListener("visibilitychange", tick)
    return () => {
      clearInterval(i)
      document.removeEventListener("visibilitychange", tick)
    }
  }, [running, stop])
  useEffect(() => {
    if (!running) return
    if (previous.current !== v.index) {
      previous.current = v.index
      const a = audio.current
      if (o.sound && a && a.state === "running") {
        const osc = a.createOscillator(),
          gain = a.createGain(),
          n = a.currentTime
        osc.frequency.value = 780
        gain.gain.setValueAtTime(0.12, n)
        gain.gain.exponentialRampToValueAtTime(0.001, n + 0.32)
        osc.connect(gain)
        gain.connect(a.destination)
        osc.start(n)
        osc.stop(n + 0.32)
        osc.onended = () => {
          osc.disconnect()
          gain.disconnect()
        }
      }
    }
    if (v.done) {
      H((Number(o.minutes) * 60 + Number(o.seconds)) * 1000)
      S(null)
    }
  }, [v.index, v.done, o, running])
  useEffect(
    () => () => {
      if (audio.current) void audio.current.close().catch(() => {})
    },
    [],
  )
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        e.code !== "Space" ||
        e.repeat ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        document.querySelector('[role="dialog"]') ||
        (e.target instanceof Element &&
          e.target.closest(
            "input,textarea,select,button,a,[role=checkbox],[contenteditable=true]",
          ))
      )
        return
      e.preventDefault()
      toggle()
    }
    document.addEventListener("keydown", key)
    return () => document.removeEventListener("keydown", key)
  })
  const rows = splitLaps(times, Math.max(ms, times.at(-1) || 0)),
    display = running ? "Pause" : dirty ? "Resume" : "Start",
    duration = Number(o.minutes) * 60 + Number(o.seconds),
    setOpt = (k: string, n: number) => {
      reset()
      O((p) => ({ ...p, [k]: n }))
    }
  return (
    <BenchFrame
      id={id}
      status={
        audioError ||
        (running
          ? pomo
            ? "Round " + v.round + " · " + v.phase
            : "Running"
          : v.done
            ? "Time’s up"
            : "Space to start / pause")
      }
      commands={
        <>
          <Button size="sm" variant="outline" onClick={reset}>
            Reset
          </Button>
          {stop && (
            <Button
              size="sm"
              variant="outline"
              disabled={!running}
              onClick={lap}
            >
              Lap
            </Button>
          )}
          <Button size="sm" disabled={timer && !duration} onClick={toggle}>
            {display}
          </Button>
        </>
      }
    >
      <div className="clock-workspace">
        <nav className="draw-tabs" aria-label="Clock tools">
          {clockIds.map((x, i) => (
            <Link
              key={x}
              aria-current={x === id ? "page" : undefined}
              href={"/tools/" + x + "/"}
            >
              {names[i]}
            </Link>
          ))}
        </nav>
        <Card className="clock-face">
          {pomo && (
            <p>
              Round {v.round} · {v.phase}
            </p>
          )}
          <output aria-label="Clock display" aria-live="off">
            {v.label}
          </output>
          {timer && v.done && <strong role="status">TIME’S UP</strong>}
        </Card>
        {!stop && (
          <Card className="clock-settings">
            {!running && (
              <>
                <div className="clock-fields">
                  {spec.fields
                    .filter((f) => f.type === "number")
                    .map((f) => (
                      <Field key={f.key}>
                        <FieldLabel htmlFor={"time-" + f.key}>
                          {f.label}
                        </FieldLabel>
                        <Input
                          id={"time-" + f.key}
                          type="number"
                          min={f.min}
                          max={f.max}
                          value={String(o[f.key])}
                          onChange={(e) => {
                            const n = e.target.valueAsNumber
                            if (Number.isInteger(n) && n >= f.min && n <= f.max)
                              setOpt(f.key, n)
                          }}
                        />
                      </Field>
                    ))}
                </div>
                {timer ? (
                  <div className="stamp-presets">
                    {[1, 3, 5, 10, 15, 30, 60].map((n) => (
                      <Button
                        size="sm"
                        key={n}
                        variant="outline"
                        onClick={() => {
                          reset()
                          O((p) => ({ ...p, minutes: n, seconds: 0 }))
                        }}
                      >
                        {n} min
                      </Button>
                    ))}
                  </div>
                ) : (
                  <small>A long break follows every fourth focus round.</small>
                )}
              </>
            )}
            <Field orientation="horizontal">
              <Checkbox
                id="clock-sound"
                checked={!!o.sound}
                onCheckedChange={(v) => {
                  O((p) => ({ ...p, sound: v === true }))
                  if (v) enableSound()
                }}
              />
              <FieldLabel htmlFor="clock-sound">
                Play a sound when time is up
              </FieldLabel>
            </Field>
          </Card>
        )}
        {rows.length > 0 && (
          <Card className="clock-settings">
            <header>
              {rows.length} laps{" "}
              <CopyButton
                label="Copy laps"
                text={rows
                  .map((r) => "Lap " + r.lap + "\t" + r.split + " / " + r.total)
                  .join("\n")}
              />
            </header>
            <Table aria-label="Stopwatch laps">
              <TableBody>
                {rows.toReversed().map((r) => (
                  <TableRow key={r.lap}>
                    <TableCell>Lap {r.lap}</TableCell>
                    <TableCell>
                      {r.split} / {r.total}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        )}
        {!running && !v.done && (
          <small>
            <Kbd>Space</Kbd> to start / pause
          </small>
        )}
      </div>
    </BenchFrame>
  )
}
