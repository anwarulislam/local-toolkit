"use client"
import { useEffect, useState } from "react"
import { base64, base64urlnopad, hex } from "@scure/base"
import {
  Binary,
  Cat,
  BookText,
  Download,
  Eye,
  EyeOff,
  Hash,
  KeyRound,
  LockKeyhole,
  Plus,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react"
import { describeTool, runTool, type Options, type Result } from "@/core"
import { BenchFrame } from "../bench-frame"
import { Button } from "../ui/button"
import { Switch } from "../ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs"
import { ToolControl } from "../editors/tool-form"
import { CopyButton } from "../copy-button"
import { downloadResult } from "../pdf/use-document"

import { CatPassword } from "./cat-password"

const generators = [
  ["Password", "password-generator", LockKeyhole],
  ["Passphrase", "passphrase-generator", BookText],
  ["PIN", "pin-generator", Hash],
  ["Random string", "random-string", Binary],
  ["Secret key", "secret-generator", KeyRound],
  ["Cat Password", "cat", Cat],
] as const
type Mode = (typeof generators)[number][0]
function initialMode(id: string): Mode {
  if (id === "random-hex") return "Random string"
  if (id === "random-base64") return "Secret key"
  return generators.find((g) => g[1] === id)?.[0] ?? "Password"
}
export function PassphrasePage({ id }: { id: string }) {
  const key = "toolkit:generator:" + id,
    [mode, setMode] = useState<Mode | null>(null)
  useEffect(() => {
    let saved = null
    try {
      saved = sessionStorage.getItem(key)
    } catch {}
    setMode(generators.find((g) => g[0] === saved)?.[0] ?? initialMode(id))
  }, [id, key])
  return (
    <BenchFrame
      id={id}
      status="Generated locally · Values are never saved to browser storage"
    >
      {mode && (
        <Tabs
          value={mode}
          onValueChange={(value) => {
            const next = generators.find((g) => g[0] === value)
            if (!next) return
            setMode(next[0])
            try {
              sessionStorage.setItem(key, next[0])
            } catch {}
          }}
          className="@container min-w-0 gap-5 p-3 sm:p-6"
        >
          <TabsList
            aria-label="Generator"
            className="data-horizontal:h-auto grid w-full grid-cols-3 @4xl:flex @4xl:w-fit justify-start gap-1 rounded-xl border bg-card p-1"
          >
            {generators.map(([name, , Icon]) => (
              <TabsTrigger
                key={name}
                value={name}
                className="h-9 min-w-0 flex-none px-0 text-[11px] data-active:bg-secondary @md:text-xs @4xl:px-3 @5xl:px-4 @5xl:text-sm"
              >
                <Icon className="hidden @md:block" />
                {name}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent key={mode} value={mode} className="min-w-0">
            {mode === "Cat Password" ? (
              <CatPassword />
            ) : (
              <Generator mode={mode} id={id} />
            )}
          </TabsContent>
        </Tabs>
      )}
    </BenchFrame>
  )
}

function keyFormats(value: string, encoding: string) {
  const bytes =
    encoding === "Hex"
      ? hex.decode(value)
      : encoding === "Base64"
        ? base64.decode(value)
        : base64urlnopad.decode(value)
  return {
    HEX: hex.encode(bytes),
    BASE64: base64.encode(bytes),
    BASE64URL: base64urlnopad.encode(bytes),
  }
}
function Generator({ mode, id }: { mode: Mode; id: string }) {
  const random = mode === "Random string",
    phrase = mode === "Passphrase",
    tool = random
      ? "passphrase-generator"
      : generators.find((g) => g[0] === mode)![1],
    fields = describeTool(tool).fields,
    [options, setOptions] = useState<Options>(() => ({
      ...Object.fromEntries(fields.map((f) => [f.key, f.initial])),
      ...(random
        ? {
            mode,
            length: 32,
            alphabet: id === "random-hex" ? "Hex" : "A-z 0-9",
            count: 1,
          }
        : {}),
      ...(mode === "Secret key" && id === "random-base64"
        ? { encoding: "Base64" }
        : {}),
    })),
    [request, setRequest] = useState({ append: false }),
    [result, setResult] = useState<Result | null>(null),
    [error, setError] = useState(""),
    [hidden, setHidden] = useState(false),
    values = result ? String(result.value).split("\n") : [],
    first = values[0] || "",
    bits = Number(
      result?.metrics?.bits ??
        result?.metrics?.["Entropy per value (bits)"] ??
        0,
    ),
    encodings =
      mode === "Secret key" && first
        ? keyFormats(first, String(options.encoding))
        : null,
    visible = random
      ? [
          "length",
          "alphabet",
          ...(options.alphabet === "Custom" ? ["custom"] : []),
          "count",
        ]
      : phrase
        ? ["words", "separator", "cap", "digit", "count"]
        : fields.map((f) => f.key)
  useEffect(() => {
    let live = true
    setError("")
    void runTool(tool, "", options)
      .then((r) => {
        if (live)
          setResult((old) =>
            request.append && old
              ? { ...r, value: old.value + "\n" + r.value }
              : r,
          )
      })
      .catch((e) => {
        if (live) {
          setResult(null)
          setError(e.message)
        }
      })
    return () => {
      live = false
    }
  }, [tool, options, request])
  function change(key: string, value: Options[string]) {
    setResult(null)
    setRequest({ append: false })
    setOptions((prev) => ({ ...prev, [key]: value }))
  }
  const conceal = (text: string) =>
    hidden ? "•".repeat(Math.min(text.length, 32)) : text
  return (
    <div className="grid min-w-0 items-start gap-5 @2xl:grid-cols-[minmax(0,1fr)_clamp(19rem,28%,25rem)]">
      <section className="relative flex min-h-72 min-w-0 flex-col justify-between gap-6 overflow-hidden rounded-2xl bg-[#101f22] p-5 text-white @2xl:min-h-80 @2xl:p-7 [background-image:radial-gradient(ellipse_at_50%_105%,#224739,transparent_75%),radial-gradient(#ffffff0d_1px,transparent_1px)] [background-size:auto,18px_18px]">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-50/80">
          <span className="flex items-center gap-2">
            <ShieldCheck size={16} />
            {bits} bits of entropy
          </span>
          <div className="flex items-center gap-2">
            {first.length} characters
            <Button
              variant="ghost"
              size="icon"
              aria-label={hidden ? "Show values" : "Hide values"}
              title={hidden ? "Show values" : "Hide values"}
              onClick={() => setHidden(!hidden)}
            >
              {hidden ? <EyeOff /> : <Eye />}
            </Button>
          </div>
        </div>
        {error ? (
          <p role="alert" className="text-center text-rose-200">
            {error}
          </p>
        ) : (
          <strong className="select-all text-center font-mono text-[clamp(1.15rem,3cqw,2.6rem)] leading-snug font-medium break-all whitespace-pre-wrap text-[#d2ffac]">
            {conceal(first)}
          </strong>
        )}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button
            className="h-10 rounded-full bg-[#c3fa8f] px-5 text-[#162415] hover:bg-[#daffb9]"
            onClick={() => setRequest({ append: false })}
          >
            <RefreshCw />
            Generate
          </Button>
          <CopyButton label="Copy" result text={first} />
        </div>
      </section>
      <section className="grid min-w-0 grid-cols-1 gap-5 rounded-2xl border bg-card p-5 @2xl:col-start-2 @2xl:row-span-2 @2xl:row-start-1">
        <h2 className="flex items-center gap-2 font-semibold">
          <SlidersHorizontal size={16} />
          {mode} settings
        </h2>
        {fields
          .filter((f) => visible.includes(f.key))
          .map((f) =>
            f.type === "boolean" ? (
              <label
                key={f.key}
                className="flex cursor-pointer items-center justify-between gap-3"
              >
                {f.label}
                <Switch
                  checked={!!options[f.key]}
                  onCheckedChange={(v) => change(f.key, v)}
                />
              </label>
            ) : (
              <div
                key={f.key}
                className={f.key === "count" ? "border-t pt-4" : "min-w-0"}
              >
                <ToolControl
                  f={f}
                  v={options[f.key]}
                  change={(v) => change(f.key, v)}
                />
              </div>
            ),
          )}
        {phrase && (
          <p className="text-xs text-muted-foreground">
            Each word is drawn independently from a list of 2,048 words.
          </p>
        )}
      </section>
      <div className="grid min-w-0 gap-5">
        {encodings && (
          <section className="divide-y rounded-2xl border bg-card px-5">
            {Object.entries(encodings).map(([label, text]) => (
              <div
                key={label}
                className="flex items-center justify-between gap-3 py-3"
              >
                <div>
                  <h3 className="mb-1 text-xs font-medium text-muted-foreground">
                    {label}
                  </h3>
                  <code className="break-all">{conceal(text)}</code>
                </div>
                <CopyButton text={text} label={"Copy " + label} />
              </div>
            ))}
          </section>
        )}
        <section className="min-w-0 rounded-2xl border bg-card">
          <header className="flex flex-wrap items-center gap-2 p-4">
            <h2 className="mr-auto font-semibold">
              Batch{" "}
              <span className="ml-1 rounded bg-muted px-2 py-1 text-xs">
                {values.length}
              </span>
            </h2>
            <Button
              size="sm"
              variant="outline"
              disabled={!first}
              onClick={() => setRequest({ append: true })}
            >
              <Plus />
              More
            </Button>
            <CopyButton text={values.join("\n")} label="Copy all" result />
            <Button
              size="icon-sm"
              variant="ghost"
              disabled={!first}
              title="Download text file"
              aria-label="Download text file"
              onClick={() =>
                downloadResult(values.join("\n"), "text/plain", id + ".txt")
              }
            >
              <Download />
            </Button>
          </header>
          {values.length > 1 ? (
            <ol className="max-h-80 overflow-auto">
              {values.map((v, i) => (
                <li
                  className="flex items-center gap-3 border-t px-4 py-2"
                  key={i}
                >
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {i + 1}
                  </span>
                  <code className="mr-auto break-all whitespace-pre-wrap">
                    {conceal(v)}
                  </code>
                  <CopyButton label={"Copy value " + (i + 1)} text={v} />
                </li>
              ))}
            </ol>
          ) : (
            <p className="px-4 pb-4 text-xs text-muted-foreground">
              Use More to add another value to this batch.
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
