"use client"
import { useState, useEffect, useMemo } from "react"
import { base32nopad } from "@scure/base"
import { BenchFrame } from "../bench-frame"
import { ToolInput } from "../editors/tool-form"
import { useTextJob } from "../editors/use-text-job"
import { Segments } from "../editors/codec-workspace"
import { Button } from "../ui/button"
import { Card } from "../ui/card"
import { Progress } from "../ui/progress"
import { CopyButton } from "../copy-button"
import { URI, TOTP } from "otpauth"
export function TotpPage({ id }: { id: string }) {
  const [s, S] = useState(""),
    [time, T] = useState(0),
    [o, O] = useState({
      digits: "6",
      period: "30",
      algorithm: "SHA-1",
      issuer: "",
      account: "account",
    }),
    [qr, Q] = useState(""),
    step = Math.max(
      0,
      Math.floor(time / (Number(o.period) * 1000)) * Number(o.period) * 1000,
    ),
    opts = useMemo(() => ({ ...o, time: step }), [o, step]),
    job = useTextJob(id, s, opts),
    r = job.result,
    m = r?.metrics,
    uri = String(m?.uri || "")
  useEffect(() => {
    T(Date.now())
    const timer = setInterval(() => T(Date.now()), 500)
    return () => clearInterval(timer)
  }, [])
  useEffect(() => {
    let live = true
    Q("")
    if (uri)
      void import("qrcode")
        .then((q) => q.toDataURL(uri, { width: 168, margin: 2 }))
        .then((v) => {
          if (live) Q(v)
        })
        .catch(() => {})
    return () => {
      live = false
    }
  }, [uri])
  const set = (k: string, v: string) => O((p) => ({ ...p, [k]: v }))
  const input = (v: string) => {
    if (v.startsWith("otpauth://")) {
      try {
        const t = URI.parse(v)
        if (t instanceof TOTP) {
          S(t.secret.base32)
          O({
            digits: String(t.digits),
            period: String(t.period),
            algorithm: t.algorithm.replace(/^SHA(\d+)$/, "SHA-$1"),
            issuer: t.issuer,
            account: t.label,
          })
          return
        }
      } catch {
        /* Show parser errors as the user types. */
      }
    }
    S(v)
  }
  return (
    <BenchFrame
      id={id}
      status={
        s
          ? job.error || "Codes are computed locally"
          : "Paste a 2FA secret or otpauth:// link"
      }
      commands={
        <Button
          size="sm"
          onClick={() =>
            S(base32nopad.encode(crypto.getRandomValues(new Uint8Array(20))))
          }
        >
          New secret
        </Button>
      }
    >
      <div className="worksheet-layout">
        <Card className="audio-card">
          <ToolInput
            label="Secret (Base32) or otpauth:// URI"
            value={s}
            change={input}
          />
          <small>Your secret stays in this tab and is never saved.</small>
          {r && (
            <div>
              <h2>Current code</h2>
              <strong className="font-mono text-3xl">
                {String(r.value)
                  .match(/.{1,3}/g)
                  ?.join(" ")}
              </strong>
              <CopyButton label="Copy code" text={String(r.value)} />
              <Progress
                value={
                  100 -
                  (100 * ((time / 1000) % Number(o.period))) / Number(o.period)
                }
              />
              <small>
                Previous {m?.previous} · Next {m?.next}
              </small>
            </div>
          )}
          {(["digits", "period", "algorithm"] as const).map((k, i) => (
            <Segments
              key={k}
              caption
              label={["Digits", "Period", "Algorithm"][i]}
              choices={
                [
                  ["6", "8"],
                  ["30", "60"],
                  ["SHA-1", "SHA-256", "SHA-512"],
                ][i]
              }
              value={o[k]}
              change={(v) => set(k, v)}
            />
          ))}
          {s && job.error && <p role="alert">{job.error}</p>}
        </Card>
        {uri && (
          <Card className="audio-card">
            <h2>Set up an authenticator app</h2>
            <ToolInput
              label="Issuer"
              value={o.issuer}
              change={(v) => set("issuer", v)}
            />
            <ToolInput
              label="Account"
              value={o.account}
              change={(v) => set("account", v)}
            />
            {qr && (
              <img
                src={qr}
                width={168}
                height={168}
                alt="Authenticator setup QR code"
              />
            )}
            <code className="break-all">{uri}</code>
            <CopyButton label="Copy URI" text={uri} />
            <CopyButton label="Copy secret" text={String(m?.secret || "")} />
          </Card>
        )}
      </div>
    </BenchFrame>
  )
}
