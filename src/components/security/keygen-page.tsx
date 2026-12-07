"use client"
import { useState, useRef, useEffect } from "react"
import { runTool, describeTool, type Result } from "@/core"
import { keyTypes, keyFormats } from "@/core/engines/keygen-specs"
import type { KeyOutput } from "@/core/engines/keygen"
import { BenchFrame } from "../bench-frame"
import { MenuSelect } from "../menu-select"
import { ToolInput } from "../editors/tool-form"
import { Segments } from "../editors/codec-workspace"
import { Card } from "../ui/card"
import { Button } from "../ui/button"
import { Field, FieldLabel } from "../ui/field"
import { Textarea } from "../ui/textarea"
import { CopyButton } from "../copy-button"
import { downloadResult } from "../pdf/use-document"
export function KeygenPage({ id }: { id: string }) {
  const [type, T] = useState(String(describeTool(id).fields[0].initial)),
    [format, F] = useState(id === "rsa-key-generator" ? "PEM" : "OpenSSH"),
    [comment, C] = useState(""),
    [r, R] = useState<Result | null>(null),
    [error, E] = useState(""),
    [busy, B] = useState(false),
    seq = useRef(0),
    k: KeyOutput | undefined = r && JSON.parse(String(r.value))[format]
  useEffect(
    () => () => {
      seq.current++
    },
    [],
  )
  const reset = () => {
    seq.current++
    R(null)
    E("")
    B(false)
  }
  async function generate() {
    const n = ++seq.current
    B(true)
    E("")
    try {
      const v = await runTool(id, "", { type, comment })
      if (n === seq.current) R(v)
    } catch (e) {
      if (n === seq.current)
        E(
          e instanceof Error
            ? e.message
            : "Key generation unavailable in this browser.",
        )
    } finally {
      if (n === seq.current) B(false)
    }
  }
  return (
    <BenchFrame
      id={id}
      status={
        error ||
        (busy
          ? "Generating…"
          : String(r?.metrics?.status || "Choose a key type and generate"))
      }
      commands={
        <Button size="sm" onClick={() => void generate()} disabled={busy}>
          {r ? "Generate new" : "Generate key pair"}
        </Button>
      }
    >
      <div className="grid content-start gap-4 p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="key-type">Key type</FieldLabel>
            <MenuSelect
              id="key-type"
              label="Key type"
              options={keyTypes}
              value={type}
              change={(v) => {
                reset()
                T(v)
              }}
            />
          </Field>
          <ToolInput
            label="Comment"
            value={comment}
            placeholder="you@laptop"
            change={(v) => {
              reset()
              C(v)
            }}
          />
        </div>
        {error && <p role="alert">{error}</p>}
        {k && (
          <>
            <Segments
              label="Key format"
              choices={keyFormats}
              value={format}
              change={F}
            />
            <div className="grid gap-3 md:grid-cols-2">
              {["public", "private"].map((key, i) => {
                const title =
                    format === "PEM"
                      ? i
                        ? "Private key (PKCS#8)"
                        : "Public key (SPKI)"
                      : format === "OpenSSH"
                        ? i
                          ? "Private key (~/.ssh)"
                          : "Public key (authorized_keys, GitHub, servers)"
                        : i
                          ? "Private JWK"
                          : "Public JWK",
                  v = i ? k.private : k.public,
                  name = i ? k.privName : k.pubName
                return (
                  <Card key={key} className="p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2>{title}</h2>
                      <CopyButton text={v} label={"Copy " + key + " key"} />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          downloadResult(
                            v,
                            format === "JWK"
                              ? "application/json"
                              : "application/octet-stream",
                            name,
                          )
                        }
                      >
                        {name}
                      </Button>
                    </div>
                    <Textarea
                      className="min-h-44 font-mono"
                      readOnly
                      aria-label={title}
                      value={v}
                    />
                  </Card>
                )
              })}
            </div>
            {format === "OpenSSH" && (
              <p>
                Fingerprint {r?.metrics?.fingerprint}. This private key has no
                passphrase. Restrict access to the file and use ssh-keygen to
                add a passphrase before storing it.
              </p>
            )}
          </>
        )}
        <small>
          Keys are generated by Web Crypto and exist only in this tab until you
          copy or download them.
        </small>
      </div>
    </BenchFrame>
  )
}
